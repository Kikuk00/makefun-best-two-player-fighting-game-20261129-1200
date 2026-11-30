// EMBER CLASH — tuning constants for the arena, the clock and the fighters.
// One place for every number the combat and render code share, so a balance
// tweak never means hunting through the fight logic.

export const ARENA = {
  width: 1280,
  height: 720,
  groundY: 600,
  leftWall: 70,
  rightWall: 1210,
  floorTop: 600,
};

export const MATCH = {
  maxHealth: 100,
  maxMeter: 100,
  roundsToWin: 2,
  roundSeconds: 60,
  introFrames: 90, // "ROUND 1" banner before the fighters may move
  roundEndFrames: 150, // "K.O.!" banner before the next round starts
  matchEndFrames: 240,
};

export const PHYSICS = {
  gravity: 0.9,
  walkPush: 0.6, // how hard fighters shove each other apart when they overlap
  fighterHalfWidth: 34,
  bodyHeight: 132,
};

export const FEEL = {
  jabHitstop: 4,
  heavyHitstop: 7,
  superHitstop: 10,
  shakeHeavy: 7,
  shakeSuper: 12,
  chipDamage: 1, // blocked hits still sting a little
  meterOnDeal: 9, // meter gained when your attack lands
  meterOnTake: 6, // meter gained when you are hit
  meterOnBlock: 4, // meter gained when you block a hit
};

// Frame data is in 60fps frames: startup (before the hitbox is live),
// active (the hitbox is live), recover (vulnerable again after the swing).
// Every move reads differently on purpose: jab is quick and short, heavy is
// slow and long, uppercut is slow and tall, sweep is low and unblockable.
export const MOVE_TABLE = {
  jab: {
    startup: 5, active: 3, recover: 9,
    range: 82, height: 46, damage: 5,
    hitstun: 11, blockstun: 7, knockback: 3, launch: 0,
    hitstop: 4, shake: 2,
  },
  heavy: {
    startup: 13, active: 4, recover: 22,
    range: 122, height: 52, damage: 12,
    hitstun: 17, blockstun: 11, knockback: 9, launch: 0,
    hitstop: 7, shake: 7,
  },
  upper: {
    startup: 11, active: 5, recover: 25,
    range: 88, height: 96, damage: 14,
    hitstun: 20, blockstun: 12, knockback: 5, launch: 10,
    hitstop: 7, shake: 6,
  },
  sweep: {
    startup: 10, active: 4, recover: 19,
    range: 104, height: 30, damage: 8,
    hitstun: 15, blockstun: 0, knockback: 6, launch: 0,
    hitstop: 5, shake: 4, low: true, knockdown: true,
  },
  super: {
    startup: 8, active: 12, recover: 30,
    range: 150, height: 70, damage: 22,
    hitstun: 26, blockstun: 16, knockback: 14, launch: 6,
    hitstop: 10, shake: 12, projectile: true,
  },
};
