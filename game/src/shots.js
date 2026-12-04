// Staged scenes for screenshots: each one builds a fixed, readable
// moment of the game from a seed, so the same shot comes out the same
// every time it is rendered. The game reads ?shot=start|play|end&seed=N
// from the page URL and stages that scene instead of starting fresh.
import { BASKET, VIEW } from './config.js';
import { PHASE, startGame, step } from './state.js';

export const SHOT_NAMES = ['start', 'play', 'end'];

export function stageShot(name, game) {
  if (name === 'start') {
    game.phase = PHASE.TITLE;
    return;
  }
  startGame(game);
  if (name === 'play') {
    // A round well under way: SUNSET half spelled, a combo running, the
    // basket mid-screen under a sky full of letters.
    game.target = { word: 'SUNSET', clue: 'The sky turns gold as day ends' };
    game.usedWords = ['SUNSET'];
    game.filled = 3; // S-U-N caught, S-E-T still to come
    game.score = 240;
    game.combo = 3;
    game.bestCombo = 3;
    game.hearts = 3;
    game.level = 2;
    game.wordsDone = 1;
    game.basketX = (VIEW.width - BASKET.width) / 2 + 60;
    game.tray = [
      { letter: 'S', good: true },
      { letter: 'U', good: true },
      { letter: 'N', good: true },
      { letter: 'Q', good: false },
    ];
    // Letters staged below the clue lines (which end near y=200), spread
    // across the sky so no tile covers the word, the clue or the HUD.
    game.letters = [
      { letter: 'S', x: 300, y: 280, speed: 150, needed: true, wobble: 0.4, caught: false },
      { letter: 'E', x: 470, y: 230, speed: 150, needed: false, wobble: 1.1, caught: false },
      { letter: 'T', x: 620, y: 340, speed: 150, needed: false, wobble: 2.2, caught: false },
      { letter: 'A', x: 150, y: 370, speed: 150, needed: false, wobble: 0.2, caught: false },
      { letter: 'R', x: 760, y: 260, speed: 150, needed: false, wobble: 1.7, caught: false },
    ];
    // One small step so particles and floats settle into place.
    step(game, 0.016);
    return;
  }
  if (name === 'end') {
    game.phase = PHASE.OVER;
    game.score = 1240;
    game.wordsDone = 4;
    game.level = 5;
    game.bestCombo = 5;
    game.longestWord = 7;
    game.hearts = 0;
    game.target = { word: 'RAINBOW', clue: 'Colour arched across the rain' };
    game.filled = 4;
    game.tray = [
      { letter: 'R', good: true },
      { letter: 'A', good: true },
      { letter: 'I', good: true },
      { letter: 'N', good: true },
      { letter: 'Z', good: false },
    ];
    return;
  }
  throw new Error(`unknown shot: ${name}`);
}
