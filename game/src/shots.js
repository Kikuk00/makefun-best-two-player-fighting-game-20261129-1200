// EMBER CLASH — screenshot staging and the demo autopilot.
// `?shot=title|clash|super|ko` freezes the game in a composed frame so the
// screenshots show the real game at its best: both fighters, health bars,
// a hit landing, a round ending with a winner. `?demo=1` hands both
// fighters to a simple autopilot so the fight can be play-tested headless:
// the autopilot walks, attacks and blocks, and a real round really ends.

import { ARENA, MATCH } from './config.js';
import { moveData } from './fighters.js';

/** Read the staging request out of the page URL, if any. */
export function shotFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('shot');
  } catch {
    return null;
  }
}

export function demoFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('demo') === '1';
  } catch {
    return false;
  }
}

/**
 * Compose one frozen frame for a screenshot. Returns true when the game
 * should stop advancing (the frame is staged, not simulated).
 */
export function stageShot(game, name) {
  const { p1, p2 } = game;
  game.phase = 'fight';
  game.phaseFrame = 0;
  game.timerFrames = 42 * 60;
  game.hitstop = 0;
  game.shake = 0;
  game.frozen = true;

  if (name === 'title') {
    game.phase = 'title';
    return true;
  }

  if (name === 'clash') {
    // Mid-fight: Pyra's heavy slash is landing on Sable, sparks flying,
    // both health bars already dented.
    p1.x = 560;
    p2.x = 690;
    p1.hp = 62;
    p2.hp = 38;
    p1.ghostHp = 62;
    p2.ghostHp = 46;
    p1.meter = 55;
    p2.meter = 80;
    p1.state = 'attack';
    p1.move = 'heavy';
    p1.stateFrame = moveData('pyra', 'heavy').startup + 1;
    p2.state = 'hitstun';
    p2.stateFrame = 2;
    p2.hitstunFrames = 17;
    game.particles.spawnHitSpark(655, 505, '#ffd166', true);
    game.particles.spawnDamageNumber(655, 460, '12', '#ffd166');
    // A frozen frame never ages particles, so drop the flash blob: the
    // spark lines alone must carry the hit.
    game.particles.list = game.particles.list.filter((p) => p.kind !== 'flash');
    game.hitstop = 7;
    return true;
  }

  if (name === 'super') {
    // Pyra's super wave is mid-screen, Sable is reeling from it.
    p1.x = 480;
    p2.x = 780;
    p1.hp = 74;
    p2.hp = 51;
    p1.ghostHp = 74;
    p2.ghostHp = 51;
    p1.meter = 0;
    p2.meter = 100;
    p1.state = 'attack';
    p1.move = 'super';
    p1.stateFrame = moveData('pyra', 'super').startup + 4;
    p2.state = 'hitstun';
    p2.stateFrame = 4;
    p2.hitstunFrames = 26;
    game.particles.spawnSuperWave(620, 520, '#ff8a3d');
    game.particles.spawnHitSpark(745, 505, '#ff8a3d', true);
    game.particles.spawnDamageNumber(745, 460, '22', '#ff8a3d');
    game.particles.list = game.particles.list.filter((p) => p.kind !== 'flash');
    game.shake = 8;
    return true;
  }

  if (name === 'ko') {
    // The round is over: Sable is down, Pyra stands in her win pose,
    // the K.O. banner is up and Pyra already holds the first round pip.
    p1.x = 540;
    p2.x = 760;
    p1.hp = 45;
    p2.hp = 0;
    p1.ghostHp = 45;
    p2.ghostHp = 0;
    p1.meter = 30;
    p2.meter = 60;
    p1.roundsWon = 1;
    p1.state = 'win';
    p1.stateFrame = 30;
    p2.state = 'down';
    p2.stateFrame = 30;
    game.phase = 'roundEnd';
    game.phaseFrame = 40;
    game.roundEndReason = 'KO';
    game.roundWinner = p1;
    return true;
  }

  game.frozen = false;
  return false;
}

/**
 * A simple autopilot for one fighter: walk into range, pick attacks with
 * weights that fit the distance, block sometimes, jump rarely. Enough to
 * make a real fight happen with no human at the keyboard.
 */
export class DemoPilot {
  constructor() {
    this.nextThink = 0;
    this.plan = 'idle';
    this.planFrames = 0;
  }

  decide(me, foe, frame) {
    if (frame < this.nextThink) return this.plan;
    this.nextThink = frame + 18 + Math.floor(Math.random() * 24);
    const distance = Math.abs(me.x - foe.x);
    const roll = Math.random();
    if (foe.state === 'attack' && roll < 0.35) {
      this.plan = 'block';
    } else if (distance > 150) {
      this.plan = roll < 0.75 ? 'approach' : 'jump';
    } else if (distance > 95) {
      if (roll < 0.4) this.plan = 'approach';
      else if (roll < 0.65) this.plan = 'heavy';
      else if (roll < 0.85) this.plan = 'sweep';
      else this.plan = 'upper';
    } else if (me.meter >= MATCH.maxMeter && roll < 0.3) {
      this.plan = 'super';
    } else if (roll < 0.45) {
      this.plan = 'jab';
    } else if (roll < 0.7) {
      this.plan = 'heavy';
    } else if (roll < 0.85) {
      this.plan = 'upper';
    } else {
      this.plan = 'block';
    }
    this.planFrames = 0;
    return this.plan;
  }

  /** Drive a fake PlayerInput from the current plan. */
  drive(input, me, foe, frame) {
    const plan = this.decide(me, foe, frame);
    this.planFrames += 1;
    const toward = foe.x > me.x ? input.keys.right : input.keys.left;
    const away = foe.x > me.x ? input.keys.left : input.keys.right;
    input.held.clear();
    if (plan === 'approach') {
      input.held.add(toward);
    } else if (plan === 'block') {
      input.held.add(away);
      input.held.add(input.keys.block);
    } else if (plan === 'jump') {
      if (this.planFrames === 1) input.press(input.keys.jump);
      input.held.add(toward);
    } else if (this.planFrames === 1) {
      if (plan === 'jab') input.press(input.keys.jab);
      if (plan === 'heavy') input.press(input.keys.heavy);
      if (plan === 'upper') input.press(input.keys.upper);
      if (plan === 'super') input.press(input.keys.super);
      if (plan === 'sweep') {
        input.held.add(input.keys.block);
        input.press(input.keys.heavy);
      }
    }
    void ARENA;
  }
}
