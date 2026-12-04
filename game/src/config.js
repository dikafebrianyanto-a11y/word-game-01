// Wordfall tuning: one place for every number the game plays by, so a
// balance change never means hunting through the logic.
export const VIEW = { width: 960, height: 600 };

export const BASKET = {
  width: 116,
  height: 26,
  y: 548,
  speed: 620, // px per second on keyboard
};

export const LETTER = {
  size: 46, // tile side in px
  baseFall: 135, // px per second at level 1
  fallPerLevel: 14,
  spawnEvery: 0.95, // seconds between drops at level 1
  spawnFasterPerLevel: 0.045, // seconds shaved off per level, floored below
  spawnMin: 0.42,
  decoysPerNeeded: 1, // decoy letters shuffled in per needed letter
};

export const RULES = {
  hearts: 3,
  letterPoints: 10, // times the combo multiplier
  comboCap: 5,
  wordBonusBase: 50,
  wordBonusPerLetter: 15,
  completeBannerMs: 1400,
  catchFlashMs: 180,
};

export const COLOURS = {
  skyTop: '#1b1040',
  skyMid: '#57294f',
  skyLow: '#c65b39',
  horizon: '#f2a65a',
  tileFace: '#fff7e6',
  tileEdge: '#2b1b4d',
  tileGood: '#37d67a',
  tileBad: '#ff5d5d',
  tileFall: '#ffe9a8',
  basket: '#ffd166',
  basketEdge: '#7a4a12',
  ink: '#241640',
  softInk: '#5d4a7a',
  panel: 'rgba(20, 10, 46, 0.82)',
  panelEdge: '#ffd166',
  accent: '#ffd166',
  good: '#37d67a',
  bad: '#ff5d5d',
};
