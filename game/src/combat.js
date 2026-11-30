// EMBER CLASH — the fight itself: fighter state, hit resolution, meter,
// rounds and the timer. Pure logic, no drawing: render.js reads this state
// and draws it. Every frame the engine steps each fighter once, resolves
// one hit at most per attack swing, and reports events (hit, block, KO)
// for sound and particles to play.

import { ARENA, MATCH, PHYSICS, FEEL } from './config.js';
import { moveData } from './fighters.js';

/** A fighter in the arena: position, health, meter and current state. */
export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.hp = MATCH.maxHealth;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle'; // idle | walk | jump | block | attack | hitstun | blockstun | down | ko | win
    this.stateFrame = 0;
    this.move = null; // move name while state === 'attack'
    this.moveHitDone = false;
    this.airborne = false;
    this.knockedDown = false;
    this.flash = 0; // white flash frames after taking a hit
  }

  get halfWidth() {
    return PHYSICS.fighterHalfWidth * this.def.widthScale;
  }

  get height() {
    return PHYSICS.bodyHeight * this.def.heightScale;
  }

  get busy() {
    return ['attack', 'hitstun', 'blockstun', 'down', 'ko'].includes(this.state);
  }

  bodyBox() {
    return {
      left: this.x - this.halfWidth,
      right: this.x + this.halfWidth,
      top: this.y - this.height,
      bottom: this.y,
    };
  }

  startAttack(moveName) {
    this.state = 'attack';
    this.stateFrame = 0;
    this.move = moveName;
    this.moveHitDone = false;
    this.vx = 0;
  }

  startHitstun(frames, knockback, launch, down) {
    this.state = 'hitstun';
    this.stateFrame = 0;
    this.hitstunFrames = frames;
    this.vx = -this.facing * knockback;
    if (launch > 0) {
      this.vy = -launch;
      this.airborne = true;
    }
    if (down) this.knockedDown = true;
    this.flash = 4;
  }

  startBlockstun(frames, knockback) {
    this.state = 'blockstun';
    this.stateFrame = 0;
    this.blockstunFrames = frames;
    this.vx = -this.facing * knockback;
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
  }

  gainMeter(amount) {
    this.meter = Math.min(MATCH.maxMeter, this.meter + amount);
  }
}

/** One hit event, for sparks, sound and floating damage text. */
export function makeHitEvent(attacker, defender, move, blocked, x, y) {
  return {
    type: blocked ? 'block' : 'hit',
    move,
    damage: blocked ? FEEL.chipDamage : move.damage,
    x, y,
    attackerId: attacker.def.id,
    defenderId: defender.def.id,
  };
}

/** The attack's live hitbox this frame, or null outside its active window. */
export function attackHitbox(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return null;
  const data = moveData(fighter.def.id, fighter.move);
  const f = fighter.stateFrame;
  if (f < data.startup || f >= data.startup + data.active) return null;
  const reach = data.range;
  const front = fighter.x + fighter.facing * fighter.halfWidth;
  const left = fighter.facing === 1 ? front : front - reach;
  const top = fighter.move === 'sweep'
    ? ARENA.groundY - data.height
    : fighter.y - data.height - 30;
  return { left, right: left + reach, top, bottom: top + data.height, data };
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * Resolve one attacker's swing against the defender. Returns a hit event
 * or null. A blocking defender takes chip damage and blockstun — except a
 * low sweep, which breaks a standing block and knocks the defender down.
 */
export function resolveAttack(attacker, defender) {
  const box = attackHitbox(attacker);
  if (!box || attacker.moveHitDone) return null;
  if (!boxesOverlap(box, defender.bodyBox())) return null;
  attacker.moveHitDone = true;

  const data = box.data;
  const blocking = defender.state === 'block'
    && defender.facing === -attacker.facing;
  const sweepBeatsBlock = !!data.low;

  if (blocking && !sweepBeatsBlock) {
    defender.takeDamage(FEEL.chipDamage);
    defender.startBlockstun(data.blockstun, data.knockback * 0.5);
    defender.gainMeter(FEEL.meterOnBlock);
    attacker.gainMeter(FEEL.meterOnDeal * 0.5);
    const hitX = defender.x - defender.facing * defender.halfWidth;
    return makeHitEvent(attacker, defender, data, true, hitX, defender.y - 90);
  }

  defender.takeDamage(data.damage);
  defender.startHitstun(data.hitstun, data.knockback, data.launch, !!data.knockdown);
  defender.gainMeter(FEEL.meterOnTake);
  attacker.gainMeter(FEEL.meterOnDeal);
  const hitX = defender.x - defender.facing * defender.halfWidth;
  const hitY = data.launch > 0 ? defender.y - 110 : defender.y - 95;
  return makeHitEvent(attacker, defender, data, false, hitX, hitY);
}

/** Step one fighter's state machine for a frame. Returns 'landed' on landing. */
export function stepFighter(fighter, input, opponent, canAct) {
  fighter.stateFrame += 1;
  if (fighter.flash > 0) fighter.flash -= 1;

  // Face the opponent whenever free to turn.
  if (!fighter.busy && !fighter.airborne) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  switch (fighter.state) {
    case 'attack': {
      const data = moveData(fighter.def.id, fighter.move);
      const total = data.startup + data.active + data.recover;
      if (fighter.stateFrame >= total) {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
        fighter.move = null;
      }
      break;
    }
    case 'hitstun': {
      if (fighter.stateFrame >= fighter.hitstunFrames) {
        if (fighter.knockedDown) {
          fighter.state = 'down';
          fighter.stateFrame = 0;
          fighter.knockedDown = false;
        } else {
          fighter.state = 'idle';
          fighter.stateFrame = 0;
        }
      }
      break;
    }
    case 'blockstun': {
      if (fighter.stateFrame >= fighter.blockstunFrames) {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
      }
      break;
    }
    case 'down': {
      if (fighter.stateFrame >= 45) {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
      }
      break;
    }
    case 'ko':
    case 'win':
      break;
    default: {
      // Free states: idle, walk, jump, block.
      if (!canAct) {
        fighter.state = 'idle';
        break;
      }
      if (fighter.airborne) {
        fighter.state = 'jump';
        break;
      }
      if (input.isBlocking()) {
        fighter.state = 'block';
        fighter.vx = 0;
        break;
      }
      const dir = input.moveDirection(fighter.facing);
      if (dir !== 0) {
        fighter.state = 'walk';
        fighter.vx = dir * fighter.def.walkSpeed;
      } else {
        fighter.state = 'idle';
        fighter.vx = 0;
      }
      break;
    }
  }

  // Attacks only start from a free, grounded state, through the buffer.
  if (canAct && !fighter.busy && !fighter.airborne) {
    if (input.sweepQueued()) {
      input.consumeSweep();
      fighter.startAttack('sweep');
    } else {
      const action = input.takeBufferedAction();
      if (action === 'jump') {
        fighter.vy = -fighter.def.jumpSpeed;
        fighter.airborne = true;
        fighter.state = 'jump';
        fighter.stateFrame = 0;
      } else if (action === 'super' && fighter.meter >= MATCH.maxMeter) {
        fighter.meter = 0;
        fighter.startAttack('super');
      } else if (action === 'jab' || action === 'heavy' || action === 'upper') {
        fighter.startAttack(action);
      }
    }
  }

  // Knockback slides the fighter, then friction stops the slide.
  if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    fighter.vx *= 0.86;
    if (Math.abs(fighter.vx) < 0.2) fighter.vx = 0;
  }

  // Gravity and floor.
  if (fighter.airborne || fighter.vy !== 0) {
    fighter.vy += PHYSICS.gravity;
    fighter.y += fighter.vy;
    if (fighter.y >= ARENA.groundY) {
      fighter.y = ARENA.groundY;
      fighter.vy = 0;
      fighter.airborne = false;
      if (fighter.state === 'jump') {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
        return 'landed';
      }
    }
  }

  // Horizontal motion, clamped to the arena walls.
  fighter.x += fighter.vx;
  if (fighter.x < ARENA.leftWall + fighter.halfWidth) fighter.x = ARENA.leftWall + fighter.halfWidth;
  if (fighter.x > ARENA.rightWall - fighter.halfWidth) fighter.x = ARENA.rightWall - fighter.halfWidth;
  return null;
}

/** Keep the fighters from walking through each other. */
export function separateFighters(a, b) {
  const overlap = (a.halfWidth + b.halfWidth) - Math.abs(a.x - b.x);
  if (overlap <= 0) return;
  const push = (overlap / 2 + PHYSICS.walkPush);
  if (a.x < b.x) {
    a.x -= push;
    b.x += push;
  } else {
    a.x += push;
    b.x -= push;
  }
}
