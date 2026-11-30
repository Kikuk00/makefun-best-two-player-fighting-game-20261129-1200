// EMBER CLASH — the game loop and the match state machine.
// Phases: title → howto → intro ("ROUND 1") → fight → roundEnd ("K.O.!")
// → intro … → matchEnd ("PYRA WINS"). The loop steps the fight at a fixed
// 60fps, applies hitstop and screen shake, and hands every frame to the
// renderer. A frozen staged frame (for screenshots) renders but never steps.

import { ARENA, MATCH } from './config.js';
import { FIGHTERS } from './fighters.js';
import { Fighter, stepFighter, resolveAttack, separateFighters } from './combat.js';
import { InputManager } from './input.js';
import { SoundEngine } from './audio.js';
import { Particles, drawStage, drawHud, drawBanner, drawTitle, drawHowTo, drawMatchEnd, drawFighter } from './render.js';
import { shotFromUrl, demoFromUrl, stageShot, DemoPilot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const stateBox = document.getElementById('state');

class EmberClash {
  constructor() {
    this.input = new InputManager();
    this.sound = new SoundEngine();
    this.particles = new Particles();
    this.frame = 0;
    this.phase = 'title'; // title | howto | intro | fight | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.round = 1;
    this.timerFrames = MATCH.roundSeconds * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.frozen = false;
    this.matchWinner = null;
    this.roundWinner = null;
    this.roundEndReason = 'KO';
    this.demo = demoFromUrl();
    this.pilot1 = new DemoPilot();
    this.pilot2 = new DemoPilot();
    this.resetFighters();
    this.buttons = {
      start: { x: 440, y: 470, w: 400, h: 64, primary: true, hover: false },
      howto: { x: 490, y: 550, w: 300, h: 52, primary: false, hover: false },
      back: { x: 490, y: 560, w: 300, h: 52, primary: false, hover: false },
      rematch: { x: 390, y: 460, w: 220, h: 60, primary: true, hover: false },
      menu: { x: 670, y: 460, w: 220, h: 60, primary: false, hover: false },
    };
    const shot = shotFromUrl();
    if (shot) {
      stageShot(this, shot);
    } else if (this.demo) {
      this.startMatch();
    }
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  }

  resetFighters() {
    this.p1 = new Fighter(FIGHTERS.pyra, 420, 1);
    this.p2 = new Fighter(FIGHTERS.sable, 860, -1);
    this.p1.ghostHp = MATCH.maxHealth;
    this.p2.ghostHp = MATCH.maxHealth;
  }

  startMatch() {
    this.resetFighters();
    this.round = 1;
    this.matchWinner = null;
    this.startRound();
  }

  startRound() {
    this.p1.x = 420;
    this.p2.x = 860;
    this.p1.y = ARENA.groundY;
    this.p2.y = ARENA.groundY;
    this.p1.hp = MATCH.maxHealth;
    this.p2.hp = MATCH.maxHealth;
    this.p1.ghostHp = MATCH.maxHealth;
    this.p2.ghostHp = MATCH.maxHealth;
    this.p1.state = 'idle';
    this.p2.state = 'idle';
    this.p1.stateFrame = 0;
    this.p2.stateFrame = 0;
    // Meter carries between rounds; health and positions reset.
    this.timerFrames = MATCH.roundSeconds * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.phase = 'intro';
    this.phaseFrame = 0;
  }

  get timerSeconds() {
    return this.timerFrames / 60;
  }

  clickInside(button, click) {
    return click.x >= button.x && click.x <= button.x + button.w
      && click.y >= button.y && click.y <= button.y + button.h;
  }

  updateHover(mouseX, mouseY) {
    const buttons = this.phase === 'title'
      ? [this.buttons.start, this.buttons.howto]
      : this.phase === 'howto'
        ? [this.buttons.back]
        : this.phase === 'matchEnd'
          ? [this.buttons.rematch, this.buttons.menu]
          : [];
    for (const b of Object.values(this.buttons)) b.hover = false;
    for (const b of buttons) {
      b.hover = mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h;
    }
  }

  handleClicks(clicks) {
    for (const click of clicks) {
      this.sound.unlock();
      if (this.phase === 'title') {
        if (this.clickInside(this.buttons.start, click)) {
          this.sound.click();
          this.startMatch();
        } else if (this.clickInside(this.buttons.howto, click)) {
          this.sound.click();
          this.phase = 'howto';
          this.phaseFrame = 0;
        }
      } else if (this.phase === 'howto') {
        if (this.clickInside(this.buttons.back, click)) {
          this.sound.click();
          this.phase = 'title';
          this.phaseFrame = 0;
        }
      } else if (this.phase === 'matchEnd') {
        if (this.clickInside(this.buttons.rematch, click)) {
          this.sound.click();
          this.startMatch();
        } else if (this.clickInside(this.buttons.menu, click)) {
          this.sound.click();
          this.phase = 'title';
          this.phaseFrame = 0;
          this.resetFighters();
        }
      }
    }
  }

  handleKeys() {
    if (this.input.anyKeyPressed) this.sound.unlock();
    if (this.phase === 'title' && this.input.anyKeyPressed) {
      const enter = this.input.p1.held.has('Enter') || this.input.p2.held.has('Enter');
      if (enter) {
        this.sound.click();
        this.startMatch();
      }
    }
    if (this.phase === 'matchEnd' && this.input.anyKeyPressed) {
      const enter = this.input.p1.held.has('Enter') || this.input.p2.held.has('Enter');
      if (enter) {
        this.sound.click();
        this.startMatch();
      }
    }
  }

  playHitSound(event) {
    if (event.type === 'block') {
      this.sound.block();
      return;
    }
    if (event.move === 'super') this.sound.superHit();
    else if (event.move === 'heavy') this.sound.heavy();
    else if (event.move === 'upper') this.sound.upper();
    else if (event.move === 'sweep') this.sound.sweep();
    else this.sound.jab();
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    this.roundEndReason = reason;
    winner.roundsWon += 1;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = 'ko';
    loser.stateFrame = 0;
    winner.state = 'win';
    winner.stateFrame = 0;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.sound.ko();
    this.shake = 10;
    this.particles.spawnHitSpark(loser.x, loser.y - 90, '#ffffff', true);
  }

  stepFight() {
    const canAct = this.phase === 'fight';
    if (this.demo) {
      this.pilot1.drive(this.input.p1, this.p1, this.p2, this.frame);
      this.pilot2.drive(this.input.p2, this.p2, this.p1, this.frame);
    }
    this.input.tick();

    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }

    // Timer runs only while the round is live.
    if (canAct) {
      this.timerFrames -= 1;
      if (this.timerFrames <= 0) {
        this.timerFrames = 0;
        const winner = this.p1.hp === this.p2.hp
          ? (this.p1.x < this.p2.x ? this.p1 : this.p2)
          : (this.p1.hp > this.p2.hp ? this.p1 : this.p2);
        this.endRound(winner, 'TIME UP');
        return;
      }
    }

    const landed1 = stepFighter(this.p1, this.input.p1, this.p2, canAct);
    const landed2 = stepFighter(this.p2, this.input.p2, this.p1, canAct);
    if (landed1 === 'landed') {
      this.sound.land();
      this.particles.spawnDust(this.p1.x, ARENA.groundY);
    }
    if (landed2 === 'landed') {
      this.sound.land();
      this.particles.spawnDust(this.p2.x, ARENA.groundY);
    }
    separateFighters(this.p1, this.p2);

    // One swing can land once; check both directions.
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const event = resolveAttack(attacker, defender);
      if (!event) continue;
      this.playHitSound(event);
      this.hitstop = event.move.hitstop;
      this.shake = Math.max(this.shake, event.move.shake);
      const color = event.type === 'block' ? '#9be8ff' : attacker.def.colors.glow;
      if (event.type === 'block') {
        this.particles.spawnBlockSpark(event.x, event.y);
      } else {
        this.particles.spawnHitSpark(event.x, event.y, color, event.move.damage >= 12);
        this.particles.spawnDamageNumber(event.x, event.y - 40, String(event.damage), color);
      }
      if (event.move === 'super') {
        this.particles.spawnSuperWave(event.x, event.y, attacker.def.colors.glow);
      }
      if (defender.hp <= 0) {
        this.endRound(attacker, 'KO');
        return;
      }
    }

    // Ghost health drains slowly toward real health.
    for (const f of [this.p1, this.p2]) {
      if (f.ghostHp > f.hp) f.ghostHp = Math.max(f.hp, f.ghostHp - 0.4);
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.6);
  }

  loop(now) {
    requestAnimationFrame(this.loop.bind(this));
    const elapsed = now - this.lastTime;
    this.lastTime = now;
    // Fixed 60fps steps, at most 3 per frame so a slow tab never spirals.
    this.accumulator = (this.accumulator || 0) + elapsed;
    let steps = 0;
    while (this.accumulator >= 16.667 && steps < 3) {
      this.accumulator -= 16.667;
      steps += 1;
      if (!this.frozen) this.step();
    }
    if (steps === 3) this.accumulator = 0;
    this.draw();
  }

  step() {
    this.frame += 1;
    this.phaseFrame += 1;
    const clicks = this.input.takeClicks();
    if (clicks.length > 0) this.handleClicks(clicks);
    this.handleKeys();
    this.input.anyKeyPressed = false;
    this.particles.update();

    if (this.phase === 'intro') {
      if (this.phaseFrame === 1) this.sound.roundStart();
      if (this.phaseFrame >= MATCH.introFrames) {
        this.phase = 'fight';
        this.phaseFrame = 0;
      }
      // Fighters idle through the intro; no timer, no attacks.
      this.p1.state = 'idle';
      this.p2.state = 'idle';
    } else if (this.phase === 'fight') {
      this.stepFight();
    } else if (this.phase === 'roundEnd') {
      if (this.phaseFrame >= MATCH.roundEndFrames) {
        if (this.roundWinner.roundsWon >= MATCH.roundsToWin) {
          this.matchWinner = this.roundWinner;
          this.phase = 'matchEnd';
          this.phaseFrame = 0;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
    }
  }

  draw() {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    if (this.phase === 'title') {
      drawTitle(ctx, this, this.frame);
    } else if (this.phase === 'howto') {
      drawHowTo(ctx, this, this.frame);
    } else {
      drawStage(ctx, this.frame);
      // The loser is drawn first so the winner stands over them.
      const loser = this.phase === 'roundEnd' && this.roundWinner === this.p1 ? this.p2 : null;
      if (loser) drawFighter(ctx, loser, this.frame);
      drawFighter(ctx, this.p1, this.frame);
      if (this.phase !== 'roundEnd' || this.roundWinner !== this.p1) drawFighter(ctx, this.p2, this.frame);
      this.particles.draw(ctx);
      drawHud(ctx, this);
      if (this.phase === 'intro') {
        const banner = this.round === 1 ? 'ROUND 1' : this.round === 2 ? 'ROUND 2' : 'FINAL ROUND';
        const sub = this.phaseFrame < MATCH.introFrames - 30 ? '' : 'FIGHT!';
        drawBanner(ctx, banner, sub);
      } else if (this.phase === 'roundEnd') {
        const title = this.roundEndReason === 'KO' ? 'K.O.!' : 'TIME UP!';
        const sub = `${this.roundWinner.def.name} takes round ${this.round}`;
        drawBanner(ctx, title, sub);
      } else if (this.phase === 'matchEnd') {
        drawMatchEnd(ctx, this, this.frame);
      }
    }
    ctx.restore();

    // Debug hook for automated play-testing: the live state in the DOM.
    if (stateBox) {
      stateBox.textContent = JSON.stringify({
        phase: this.phase,
        round: this.round,
        p1hp: this.p1.hp,
        p2hp: this.p2.hp,
        p1state: this.p1.state,
        p2state: this.p2.state,
        frame: this.frame,
      });
    }
  }
}

new EmberClash();
