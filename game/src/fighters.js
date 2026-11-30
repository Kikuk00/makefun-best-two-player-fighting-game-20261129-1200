// EMBER CLASH — the two fighters. Pyra and Sable are original characters
// drawn from scratch in render.js; this file only holds who they are and
// how they differ to play. Pyra is the quick blade: faster on her feet and
// faster out of a jab, but her hits are lighter. Sable is the heavy tide:
// slower, longer reach, harder hits, and a sweep that travels further.

import { MOVE_TABLE } from './config.js';

export const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'Ember Blade',
    element: 'fire',
    walkSpeed: 3.6,
    jumpSpeed: 13.5,
    weight: 1.0,
    // Silhouette and palette: tall and lean, crimson and orange.
    colors: {
      skin: '#f2c19b',
      cloth: '#d93a2b',
      clothDark: '#8f1f16',
      trim: '#ff9a3d',
      hair: '#ff6b1a',
      glow: '#ffb347',
      blade: '#ffd166',
    },
    heightScale: 1.0,
    widthScale: 0.92,
    // Per-move tweaks on top of the shared MOVE_TABLE.
    moves: {
      jab: { startup: 4, damage: 5 },
      heavy: { range: 118, damage: 11 },
      upper: { damage: 13 },
      sweep: { range: 100 },
      super: { damage: 21 },
    },
    introLine: 'The ember never asks permission.',
    winLine: 'Burned out. Next challenger.',
  },
  sable: {
    id: 'sable',
    name: 'SABLE',
    title: 'Tide Fist',
    element: 'water',
    walkSpeed: 2.9,
    jumpSpeed: 12.5,
    weight: 1.15,
    // Silhouette and palette: broad and heavy, teal and deep blue.
    colors: {
      skin: '#c9a184',
      cloth: '#1f8f8a',
      clothDark: '#0f4c5c',
      trim: '#5ee6d8',
      hair: '#2b6cb0',
      glow: '#6ee7ff',
      blade: '#9be8ff',
    },
    heightScale: 1.06,
    widthScale: 1.12,
    moves: {
      jab: { startup: 6, range: 88, damage: 6 },
      heavy: { range: 132, damage: 14 },
      upper: { damage: 16, launch: 12 },
      sweep: { range: 112, damage: 9 },
      super: { damage: 24, range: 160 },
    },
    introLine: 'The tide takes what it is owed.',
    winLine: 'Washed away. The tide remains.',
  },
};

/** The full frame data for one fighter's move: shared table + fighter tweak. */
export function moveData(fighterId, moveName) {
  const fighter = FIGHTERS[fighterId];
  const base = MOVE_TABLE[moveName];
  const tweak = fighter.moves[moveName] || {};
  return { ...base, ...tweak };
}

/** Both fighters, in the order they stand on the title screen. */
export function fighterList() {
  return [FIGHTERS.pyra, FIGHTERS.sable];
}
