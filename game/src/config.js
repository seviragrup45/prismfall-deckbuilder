// Prismfall — shared constants: canvas size, palette, difficulty tiers.
// Everything is drawn on one 1280x720 canvas; no images, no fonts to load,
// no sound. Shapes and gradients only.

export const W = 1280;
export const H = 720;

export const COLORS = {
  bgDeep: '#0b1026',
  bgMid: '#17204a',
  bgGlow: '#2b2a6e',
  ink: '#f2f4ff',
  dim: '#aab4e8',
  faint: '#6f7bb8',
  panel: 'rgba(18,24,58,0.92)',
  panelEdge: '#4a5ac8',
  gold: '#ffd166',
  hp: '#ff5d73',
  hpBack: '#4a1f33',
  block: '#57c7ff',
  energy: '#ffb84d',
  good: '#5eeaa0',
  bad: '#ff7a59',
  common: '#9fb4d8',
  uncommon: '#4dd8c2',
  rare: '#ffb84d',
  attack: '#ff7a8a',
  skill: '#57c7ff',
  power: '#c792ff',
};

export const DIFFICULTIES = [
  { id: 'calm', name: 'Calm', maxHp: 85, enemyScale: 0.85, blurb: '85 HP, gentler constructs' },
  { id: 'standard', name: 'Standard', maxHp: 75, enemyScale: 1.0, blurb: '75 HP, the intended climb' },
  { id: 'harsh', name: 'Harsh', maxHp: 65, enemyScale: 1.15, blurb: '65 HP, sharper constructs' },
];

export const HAND_SIZE = 5;
export const BASE_ENERGY = 3;
export const MAX_HAND = 10;
