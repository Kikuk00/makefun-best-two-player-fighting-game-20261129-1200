// EMBER CLASH — everything the player sees: the dusk arena, the two
// fighters drawn from scratch as vector figures, hit sparks and embers,
// the health bars, meters and round banners. No images are loaded; every
// pixel is drawn here each frame, so the screenshots are the game itself.

import { ARENA, MATCH } from './config.js';
import { moveData } from './fighters.js';

/* ------------------------------------------------------------------ */
/* Particles: hit sparks, dust, embers and floating damage numbers.   */
/* ------------------------------------------------------------------ */

export class Particles {
  constructor() {
    this.list = [];
    this.embers = [];
    for (let i = 0; i < 26; i += 1) {
      this.embers.push({
        x: Math.random() * ARENA.width,
        y: ARENA.groundY - Math.random() * 320,
        r: 1 + Math.random() * 2.2,
        speed: 0.3 + Math.random() * 0.7,
        drift: (Math.random() - 0.5) * 0.4,
        phase: Math.random() * Math.PI * 2,
        hot: Math.random() < 0.5,
      });
    }
  }

  spawnHitSpark(x, y, color, big) {
    const count = big ? 22 : 12;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = (big ? 7 : 5) * (0.5 + Math.random() * 0.8);
      this.list.push({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 14 + Math.floor(Math.random() * 8), age: 0,
        color, size: big ? 4.5 : 3,
      });
    }
    this.list.push({ kind: 'flash', x, y, life: 5, age: 0, color: '#ffffff', size: big ? 46 : 30 });
  }

  spawnBlockSpark(x, y) {
    for (let i = 0; i < 8; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      this.list.push({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * 3, vy: Math.sin(angle) * 3,
        life: 10, age: 0, color: '#9be8ff', size: 2.5,
      });
    }
  }

  spawnDust(x, y) {
    for (let i = 0; i < 6; i += 1) {
      this.list.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 1.6, vy: -0.4 - Math.random() * 0.6,
        life: 18, age: 0, color: '#b8a88f', size: 5 + Math.random() * 4,
      });
    }
  }

  spawnSuperWave(x, y, color) {
    for (let i = 0; i < 26; i += 1) {
      this.list.push({
        kind: 'flame', x: x + (Math.random() - 0.5) * 40, y: y - 20 - Math.random() * 70,
        vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 2,
        life: 22, age: 0, color, size: 8 + Math.random() * 10,
      });
    }
  }

  spawnDamageNumber(x, y, text, color) {
    this.list.push({ kind: 'text', x, y, vy: -1.6, life: 40, age: 0, color, size: 22, text });
  }

  update() {
    for (const p of this.list) {
      p.age += 1;
      if (p.vx !== undefined) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.92;
        p.vy = (p.vy ?? 0) * 0.92 + (p.kind === 'spark' ? 0.12 : 0);
      }
    }
    this.list = this.list.filter((p) => p.age < p.life);
    for (const e of this.embers) {
      e.y -= e.speed;
      e.x += e.drift + Math.sin(e.phase) * 0.3;
      e.phase += 0.03;
      if (e.y < 180) {
        e.y = ARENA.groundY - 10;
        e.x = Math.random() * ARENA.width;
      }
    }
  }

  draw(ctx) {
    for (const e of this.embers) {
      const alpha = 0.35 + 0.3 * Math.sin(e.phase * 2);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = e.hot ? '#ffb347' : '#6ee7ff';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const p of this.list) {
      const t = 1 - p.age / p.life;
      if (p.kind === 'spark') {
        ctx.globalAlpha = t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else if (p.kind === 'flash') {
        ctx.globalAlpha = t * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - t) * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = t * 0.5;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + t * 0.5), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'flame') {
        ctx.globalAlpha = t * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, t * 2);
        ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = p.color;
        ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.lineWidth = 4;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }
}

/* ------------------------------------------------------------------ */
/* The arena: dusk sky, sun, mountains, stone platform, torches.      */
/* ------------------------------------------------------------------ */

export function drawStage(ctx, frame) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
  sky.addColorStop(0, '#241536');
  sky.addColorStop(0.45, '#5b2a52');
  sky.addColorStop(0.75, '#c65a3a');
  sky.addColorStop(1, '#ff8a3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.groundY + 4);

  // Low sun with a warm halo.
  const sunX = 640;
  const sunY = 430;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  halo.addColorStop(0.35, 'rgba(255, 150, 80, 0.45)');
  halo.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();

  // Far mountains, then nearer ones.
  ctx.fillStyle = '#3a2350';
  ctx.beginPath();
  ctx.moveTo(0, ARENA.groundY);
  ctx.lineTo(0, 470); ctx.lineTo(180, 380); ctx.lineTo(340, 460);
  ctx.lineTo(520, 360); ctx.lineTo(700, 470); ctx.lineTo(880, 390);
  ctx.lineTo(1060, 470); ctx.lineTo(1280, 400); ctx.lineTo(1280, ARENA.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a1840';
  ctx.beginPath();
  ctx.moveTo(0, ARENA.groundY);
  ctx.lineTo(0, 520); ctx.lineTo(220, 460); ctx.lineTo(420, 530);
  ctx.lineTo(640, 450); ctx.lineTo(860, 530); ctx.lineTo(1080, 460);
  ctx.lineTo(1280, 520); ctx.lineTo(1280, ARENA.groundY);
  ctx.closePath();
  ctx.fill();

  // Stone platform.
  const plat = ctx.createLinearGradient(0, ARENA.groundY, 0, ARENA.height);
  plat.addColorStop(0, '#6b5a4a');
  plat.addColorStop(0.12, '#54463a');
  plat.addColorStop(1, '#33291f');
  ctx.fillStyle = plat;
  ctx.beginPath();
  ctx.moveTo(40, ARENA.groundY);
  ctx.lineTo(1240, ARENA.groundY);
  ctx.lineTo(1280, ARENA.height);
  ctx.lineTo(0, ARENA.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a7663';
  ctx.fillRect(40, ARENA.groundY - 4, 1200, 6);
  ctx.fillStyle = 'rgba(255, 170, 90, 0.25)';
  ctx.fillRect(40, ARENA.groundY + 2, 1200, 3);
  // Cracks and slabs on the platform face.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (const [x1, y1, x2, y2] of [[200, 640, 260, 700], [620, 636, 600, 712], [980, 642, 1030, 700]]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  drawTorch(ctx, 110, ARENA.groundY, frame);
  drawTorch(ctx, 1170, ARENA.groundY, frame);
}

function drawTorch(ctx, x, groundY, frame) {
  const flick = Math.sin(frame * 0.35 + x) * 3;
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(x - 5, groundY - 64, 10, 64);
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(x - 9, groundY - 70, 18, 8);
  const flame = ctx.createRadialGradient(x, groundY - 88, 2, x, groundY - 88, 26);
  flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 120, 40, 0.7)');
  flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x + flick, groundY - 88, 16, 24 + flick * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.ellipse(x + flick, groundY - 84, 6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
}

/* ------------------------------------------------------------------ */
/* Fighters: vector figures posed by state.                            */
/* ------------------------------------------------------------------ */

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Joint positions in fighter-local space: origin at the feet, +x forward,
// y negative is up. Returns hip, shoulder, head, feet and hands.
function poseFor(f) {
  const s = f.state;
  const frame = f.stateFrame;
  const bob = Math.sin(frame * 0.12) * 2;
  const walkPhase = frame * 0.35;
  const p = {
    hip: { x: 0, y: -62 + bob * 0.4 },
    shoulder: { x: 3, y: -102 + bob * 0.5 },
    head: { x: 6, y: -124 + bob * 0.5 },
    frontFoot: { x: 18, y: 0 },
    backFoot: { x: -16, y: 0 },
    frontHand: { x: 26, y: -96 },
    backHand: { x: -8, y: -92 },
    lean: 0,
  };
  if (s === 'walk') {
    const swing = Math.sin(walkPhase) * 14;
    p.frontFoot.x = 18 + swing;
    p.backFoot.x = -16 - swing;
    p.hip.y = -62 + Math.abs(Math.sin(walkPhase)) * -3;
  } else if (s === 'jump') {
    p.frontFoot = { x: 14, y: -22 };
    p.backFoot = { x: -12, y: -14 };
    p.hip.y = -58;
    p.frontHand = { x: 30, y: -108 };
  } else if (s === 'block') {
    p.hip.y = -50;
    p.shoulder.y = -88;
    p.head.y = -110;
    p.frontHand = { x: 30, y: -104 };
    p.backHand = { x: 22, y: -84 };
    p.frontFoot.x = 22;
    p.backFoot.x = -20;
  } else if (s === 'attack' && f.move) {
    const data = moveData(f.def.id, f.move);
    const total = data.startup + data.active + data.recover;
    const t = Math.min(1, frame / Math.max(1, total));
    const windup = frame < data.startup ? frame / Math.max(1, data.startup) : 1;
    const extending = frame >= data.startup && frame < data.startup + data.active;
    if (f.move === 'jab') {
      p.frontHand = { x: extending ? 66 : 26 + windup * 18, y: -98 };
      p.backHand = { x: 6, y: -88 };
      p.lean = extending ? 8 : 3;
    } else if (f.move === 'heavy') {
      const swing = extending ? 1 : windup;
      p.frontHand = { x: 20 + swing * 58, y: -108 + swing * 6 };
      p.backHand = { x: -14 + swing * 30, y: -100 };
      p.lean = 6 + swing * 10;
      p.shoulder.x = 3 + swing * 6;
    } else if (f.move === 'upper') {
      const up = extending ? 1 : windup;
      p.frontHand = { x: 18 + up * 12, y: -98 - up * 52 };
      p.backHand = { x: -6, y: -90 };
      p.lean = -4 - up * 4;
    } else if (f.move === 'sweep') {
      p.hip.y = -44;
      p.shoulder.y = -84;
      p.head.y = -106;
      p.frontFoot = { x: extending ? 78 : 30 + windup * 30, y: -6 };
      p.backFoot = { x: -22, y: 0 };
      p.frontHand = { x: 8, y: -70 };
      p.backHand = { x: -14, y: -76 };
      p.lean = 10;
    } else if (f.move === 'super') {
      const wave = extending ? 1 : windup;
      p.frontHand = { x: 24 + wave * 44, y: -100 };
      p.backHand = { x: 10 + wave * 30, y: -86 };
      p.lean = 6 + wave * 6;
    }
    void t;
  } else if (s === 'hitstun' || s === 'blockstun') {
    p.lean = -12;
    p.head.x = -2;
    p.frontHand = { x: 14, y: -100 };
    p.backHand = { x: -14, y: -88 };
  } else if (s === 'win') {
    p.frontHand = { x: 16, y: -158 };
    p.backHand = { x: -12, y: -96 };
    p.lean = -3;
  }
  return p;
}

export function drawFighter(ctx, f, frame) {
  const c = f.def.colors;
  const dir = f.facing;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir * f.def.widthScale, f.def.heightScale);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko' || f.state === 'down') {
    drawDownFighter(ctx, f);
    ctx.restore();
    return;
  }

  const p = poseFor(f);
  const flash = f.flash > 0;

  // Legs.
  limb(ctx, p.hip.x, p.hip.y, p.frontFoot.x, p.frontFoot.y, 13, c.clothDark);
  limb(ctx, p.hip.x, p.hip.y, p.backFoot.x, p.backFoot.y, 13, c.clothDark);
  // Feet.
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.ellipse(p.frontFoot.x + 4, p.frontFoot.y - 2, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(p.backFoot.x - 2, p.backFoot.y - 2, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso: a tapered gi top with a belt.
  ctx.fillStyle = flash ? '#ffffff' : c.cloth;
  ctx.beginPath();
  ctx.moveTo(p.hip.x - 16, p.hip.y);
  ctx.lineTo(p.shoulder.x - 15, p.shoulder.y);
  ctx.lineTo(p.shoulder.x + 15, p.shoulder.y);
  ctx.lineTo(p.hip.x + 16, p.hip.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : c.trim;
  ctx.fillRect(p.hip.x - 17, p.hip.y - 7, 34, 7);
  // Chest emblem: a small flame for Pyra, a wave for Sable.
  ctx.fillStyle = flash ? '#ffffff' : c.glow;
  if (f.def.element === 'fire') {
    ctx.beginPath();
    ctx.moveTo(p.shoulder.x + 2, p.shoulder.y + 16);
    ctx.quadraticCurveTo(p.shoulder.x - 6, p.shoulder.y + 6, p.shoulder.x + 2, p.shoulder.y - 2);
    ctx.quadraticCurveTo(p.shoulder.x + 10, p.shoulder.y + 6, p.shoulder.x + 2, p.shoulder.y + 16);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(p.shoulder.x + 2, p.shoulder.y + 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(p.shoulder.x - 7, p.shoulder.y + 12, 18, 3);
  }

  // Back arm, then head, then front arm (front arm over the body).
  limb(ctx, p.shoulder.x - 4, p.shoulder.y + 4, p.backHand.x, p.backHand.y, 11, flash ? '#ffffff' : c.clothDark);
  drawHead(ctx, f, p, flash);
  limb(ctx, p.shoulder.x + 4, p.shoulder.y + 4, p.frontHand.x, p.frontHand.y, 12, flash ? '#ffffff' : c.skin);
  // Fist.
  ctx.fillStyle = flash ? '#ffffff' : c.skin;
  ctx.beginPath();
  ctx.arc(p.frontHand.x, p.frontHand.y, 8, 0, Math.PI * 2);
  ctx.fill();

  // Weapon / effect for the swing.
  if (f.state === 'attack' && f.move) {
    drawWeapon(ctx, f, p);
  }

  // Super aura while the meter is full.
  if (f.meter >= MATCH.maxMeter && f.state !== 'ko') {
    const pulse = 0.25 + 0.15 * Math.sin(frame * 0.25);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = c.glow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -70, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawHead(ctx, f, p, flash) {
  const c = f.def.colors;
  // Neck and head.
  ctx.fillStyle = flash ? '#ffffff' : c.skin;
  ctx.fillRect(p.shoulder.x - 4, p.shoulder.y - 12, 9, 12);
  ctx.beginPath();
  ctx.arc(p.head.x, p.head.y, 15, 0, Math.PI * 2);
  ctx.fill();
  // Eye: a determined slit.
  ctx.fillStyle = '#1a1210';
  ctx.fillRect(p.head.x + 4, p.head.y - 3, 6, 2.5);
  if (f.def.element === 'fire') {
    // Spiky ember hair.
    ctx.fillStyle = flash ? '#ffffff' : c.hair;
    ctx.beginPath();
    ctx.moveTo(p.head.x - 14, p.head.y - 6);
    ctx.lineTo(p.head.x - 18, p.head.y - 24);
    ctx.lineTo(p.head.x - 8, p.head.y - 16);
    ctx.lineTo(p.head.x - 2, p.head.y - 28);
    ctx.lineTo(p.head.x + 6, p.head.y - 16);
    ctx.lineTo(p.head.x + 14, p.head.y - 22);
    ctx.lineTo(p.head.x + 14, p.head.y - 6);
    ctx.closePath();
    ctx.fill();
    // Headband tails.
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.head.x - 12, p.head.y - 8);
    ctx.lineTo(p.head.x - 24, p.head.y + 2 + Math.sin(p.head.y) * 2);
    ctx.stroke();
  } else {
    // Topknot and headband.
    ctx.fillStyle = flash ? '#ffffff' : c.hair;
    ctx.beginPath();
    ctx.arc(p.head.x + 2, p.head.y - 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.trim;
    ctx.fillRect(p.head.x - 14, p.head.y - 12, 28, 4);
    ctx.beginPath();
    ctx.arc(p.head.x - 2, p.head.y - 12, 14, Math.PI, 0);
    ctx.fill();
  }
}

function drawWeapon(ctx, f, p) {
  const c = f.def.colors;
  const hand = p.frontHand;
  if (f.move === 'heavy' || f.move === 'upper' || f.move === 'super') {
    if (f.def.element === 'fire') {
      // Ember blade: a glowing tapered blade from the fist.
      const data = moveData(f.def.id, f.move);
      const active = f.stateFrame >= data.startup && f.stateFrame < data.startup + data.active;
      const angle = f.move === 'upper' ? -1.2 : active ? -0.35 : 0.5;
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, 0, 64, 0);
      grad.addColorStop(0, '#fff3c4');
      grad.addColorStop(0.5, c.blade);
      grad.addColorStop(1, '#ff6b1a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(56, -3);
      ctx.lineTo(68, 0);
      ctx.lineTo(56, 3);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (active) {
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = c.glow;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(hand.x - 10, hand.y - 10, 52, -1.4, 0.4);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else {
      // Tide gauntlet: a swirling water fist.
      const data = moveData(f.def.id, f.move);
      const active = f.stateFrame >= data.startup && f.stateFrame < data.startup + data.active;
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = c.glow;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, active ? 20 : 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, active ? 30 : 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  if (f.move === 'super') {
    // The wave itself: a travelling wall of the fighter's element.
    const data = moveData(f.def.id, f.move);
    const progress = Math.min(1, Math.max(0, (f.stateFrame - data.startup) / data.active));
    const waveX = hand.x + 20 + progress * 110;
    const grad = ctx.createLinearGradient(waveX - 30, 0, waveX + 30, 0);
    grad.addColorStop(0, 'rgba(255,180,60,0)');
    grad.addColorStop(0.5, f.def.element === 'fire' ? 'rgba(255,120,30,0.85)' : 'rgba(110,231,255,0.85)');
    grad.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(waveX, -70, 34, 58, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDownFighter(ctx, f) {
  const c = f.def.colors;
  // Lying flat on the platform, arms out.
  ctx.fillStyle = c.clothDark;
  ctx.fillRect(-58, -14, 116, 22);
  ctx.fillStyle = c.cloth;
  ctx.fillRect(-30, -16, 52, 24);
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(34, -6, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(40, -12, 8, 0, Math.PI * 2);
  ctx.fill();
  // Dizzy stars.
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(34 + Math.cos(a) * 22, -26 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ */
/* HUD: health bars, timer, round pips, meters, banners.              */
/* ------------------------------------------------------------------ */

export function drawHealthBar(ctx, x, y, w, h, frac, ghostFrac, color, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 12, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  // Ghost bar: the damage that has not drained away yet.
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(4 + (w - 8) * ghostFrac, 4);
  ctx.lineTo(4 + (w - 8) * ghostFrac - 8, h - 4);
  ctx.lineTo(4, h - 4);
  ctx.closePath();
  ctx.fill();
  // Live health.
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(4 + (w - 8) * frac, 4);
  ctx.lineTo(4 + (w - 8) * frac - 8, h - 4);
  ctx.lineTo(4, h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, game) {
  const { p1, p2, timerSeconds, round, frame } = game;
  const barW = 470;
  const barH = 26;

  // Health bars.
  drawHealthBar(ctx, 40, 30, barW, barH, p1.hp / MATCH.maxHealth, p1.ghostHp / MATCH.maxHealth, '#ff5a3c', false);
  drawHealthBar(ctx, 1280 - 40 - barW, 30, barW, barH, p2.hp / MATCH.maxHealth, p2.ghostHp / MATCH.maxHealth, '#2fb8ff', true);

  // Names and round pips.
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 4;
  ctx.strokeText('PYRA — Ember Blade', 44, 82);
  ctx.fillText('PYRA — Ember Blade', 44, 82);
  ctx.textAlign = 'right';
  ctx.strokeText('SABLE — Tide Fist', 1236, 82);
  ctx.fillText('SABLE — Tide Fist', 1236, 82);
  drawPips(ctx, 44, 92, p1.roundsWon);
  drawPips(ctx, 1236, 92, p2.roundsWon, true);

  // Timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 48, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 48, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = timerSeconds <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timerSeconds))), 640, 58);

  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`ROUND ${round}`, 640, 100);

  // Meters at the bottom corners.
  drawMeter(ctx, 40, 676, p1, false, frame);
  drawMeter(ctx, 1240, 676, p2, true, frame);

  // Controls hint.
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H upper · S+G sweep · R super', 640, 700);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K jab · L heavy · O upper · ↓+L sweep · P super', 640, 718);
}

function drawPips(ctx, x, y, won, rightAligned = false) {
  for (let i = 0; i < MATCH.roundsToWin; i += 1) {
    const px = rightAligned ? x - i * 26 : x + i * 26;
    ctx.fillStyle = i < won ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(px - (rightAligned ? 10 : 0) + (rightAligned ? 0 : 10), y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, fighter, flip, frame) {
  const w = 220;
  const h = 12;
  const ready = fighter.meter >= MATCH.maxMeter;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, fighter.def.colors.trim);
  grad.addColorStop(1, fighter.def.colors.glow);
  ctx.fillStyle = grad;
  ctx.fillRect(2, 2, (w - 4) * (fighter.meter / MATCH.maxMeter), h - 4);
  ctx.restore();
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillStyle = ready ? '#ffd166' : 'rgba(255,255,255,0.8)';
  const superKey = flip ? 'P' : 'R';
  const label = ready ? `SUPER READY — press ${superKey}` : 'SUPER';
  ctx.fillText(label, x, y - 6);
}

export function drawBanner(ctx, lines, subline) {
  ctx.save();
  ctx.textAlign = 'center';
  // Dark band so the text reads over any fight.
  ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
  ctx.fillRect(0, 250, ARENA.width, 150);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 250, ARENA.width, 4);
  ctx.fillRect(0, 396, ARENA.width, 4);
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 8;
  ctx.strokeText(lines, 640, 330);
  ctx.fillText(lines, 640, 330);
  if (subline) {
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(subline, 640, 372);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, frame) {
  drawStage(ctx, frame);
  // The two fighters face off behind the title.
  const ghost1 = { ...game.p1, x: 430, y: ARENA.groundY, state: 'idle', stateFrame: frame, facing: 1, flash: 0, meter: 0 };
  const ghost2 = { ...game.p2, x: 850, y: ARENA.groundY, state: 'idle', stateFrame: frame + 20, facing: -1, flash: 0, meter: 0 };
  drawFighter(ctx, ghost1, frame);
  drawFighter(ctx, ghost2, frame);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ctx.fillRect(0, 120, ARENA.width, 190);
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ff5a3c';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 10;
  ctx.strokeText('EMBER', 640, 210);
  ctx.fillText('EMBER', 640, 210);
  ctx.fillStyle = '#2fb8ff';
  ctx.strokeText('CLASH', 640, 290);
  ctx.fillText('CLASH', 640, 290);
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('PYRA, the Ember Blade  vs  SABLE, the Tide Fist', 640, 330);
  ctx.font = '18px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('A two-player fighting game — best of three rounds, sixty seconds a round.', 640, 360);
  ctx.restore();

  drawMenuButton(ctx, game.buttons.start, '▶  START FIGHT', frame);
  drawMenuButton(ctx, game.buttons.howto, 'HOW TO PLAY', frame);

  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D · W · S · F jab · G heavy · H upper · R super      P2: ←/→ · ↑ · ↓ · K jab · L heavy · O upper · P super', 640, 660);
  ctx.fillText('Click START FIGHT, or press Enter. M mutes the sound.', 640, 686);
}

export function drawMenuButton(ctx, button, label, frame) {
  const hover = button.hover;
  const pulse = button.primary ? 0.12 + 0.08 * Math.sin(frame * 0.08) : 0;
  ctx.save();
  ctx.fillStyle = hover ? '#ffd166' : button.primary ? '#ff5a3c' : 'rgba(20, 12, 30, 0.8)';
  ctx.globalAlpha = button.primary ? 0.95 + pulse : 1;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 10);
  ctx.stroke();
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = hover ? '#1a1210' : '#ffffff';
  ctx.fillText(label, button.x + button.w / 2, button.y + button.h / 2 + 8);
  ctx.restore();
}

export function drawHowTo(ctx, game, frame) {
  drawStage(ctx, frame);
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.72)';
  ctx.fillRect(140, 70, 1000, 560);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.strokeRect(140, 70, 1000, 560);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 130);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  const rows = [
    ['Move / Jump / Block', 'P1: A D / W / S      P2: ← → / ↑ / ↓'],
    ['Jab — fast, short', 'P1: F      P2: K'],
    ['Heavy — slow, long reach, big damage', 'P1: G      P2: L'],
    ['Uppercut — tall, launches the foe', 'P1: H      P2: O'],
    ['Sweep — low, breaks a block, knocks down', 'P1: S + G      P2: ↓ + L'],
    ['SUPER — needs a full meter, huge damage', 'P1: R      P2: P'],
    ['', ''],
    ['First to win 2 rounds takes the match.', 'Block to chip less damage.'],
    ['A sweep beats a block. An uppercut beats a jump.', 'Read your opponent.'],
  ];
  let y = 180;
  for (const [left, right] of rows) {
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(left, 180, y);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9be8ff';
    ctx.fillText(right, 640, y);
    y += 40;
  }
  ctx.restore();
  drawMenuButton(ctx, game.buttons.back, '◀  BACK', frame);
}

export function drawMatchEnd(ctx, game, frame) {
  const winner = game.matchWinner;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
  ctx.fillStyle = winner.def.colors.glow;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 8;
  ctx.strokeText(`${winner.def.name} WINS`, 640, 300);
  ctx.fillText(`${winner.def.name} WINS`, 640, 300);
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(winner.def.winLine, 640, 350);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`Rounds: ${game.p1.roundsWon} — ${game.p2.roundsWon}      ${winner.def.name} takes the match`, 640, 395);
  ctx.restore();
  drawMenuButton(ctx, game.buttons.rematch, '↻  REMATCH', frame);
  drawMenuButton(ctx, game.buttons.menu, 'TITLE SCREEN', frame);
}
