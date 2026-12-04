// Wordfall boot: wires the canvas, the keyboard and the mouse to the
// state machine, runs the frame loop, and plays the little synthesized
// sounds. No assets, no network: everything the game needs is in this
// folder.
import { VIEW } from './config.js';
import { createRandom } from './rng.js';
import { PHASE, createGame, startGame, step } from './state.js';
import { render } from './render.js';
import { SHOT_NAMES, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || '0');
const seed = seedParam === 0 ? (Date.now() % 2147483647) : seedParam;
const game = createGame(createRandom(seed));

const shot = params.get('shot');
if (shot && SHOT_NAMES.includes(shot)) {
  stageShot(shot, game);
} else {
  game.phase = PHASE.TITLE;
}

// --- sound: tiny WebAudio bleeps, made up on the spot ----------------------
let audio = null;
function beep(freq, ms, type = 'sine', gain = 0.08) {
  if (game.muted) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000);
  } catch {
    // Sound is garnish: a browser without audio still plays.
  }
}

let lastFilled = 0;
let lastHearts = game.hearts;
let lastPhase = game.phase;
function sounds() {
  if (game.filled > lastFilled) {
    beep(520 + game.combo * 60, 90, 'sine', 0.09);
    if (game.filled >= (game.target?.word.length ?? 0)) {
      setTimeout(() => beep(780, 140, 'sine', 0.09), 90);
      setTimeout(() => beep(1040, 180, 'sine', 0.09), 190);
    }
  }
  if (game.hearts < lastHearts) beep(140, 220, 'sawtooth', 0.06);
  if (game.phase === PHASE.OVER && lastPhase !== PHASE.OVER) {
    beep(392, 160, 'triangle', 0.08);
    setTimeout(() => beep(311, 160, 'triangle', 0.08), 170);
    setTimeout(() => beep(233, 320, 'triangle', 0.08), 340);
  }
  lastFilled = game.filled;
  lastHearts = game.hearts;
  lastPhase = game.phase;
}

// --- input -----------------------------------------------------------------
function canvasX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return ((clientX - rect.left) / rect.width) * VIEW.width;
}

function pressStart() {
  if (game.phase === PHASE.TITLE) {
    startGame(game);
    beep(660, 100, 'sine', 0.08);
  } else if (game.phase === PHASE.OVER) {
    startGame(game);
    beep(660, 100, 'sine', 0.08);
  }
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  switch (event.key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      game.keys.left = true;
      event.preventDefault();
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      game.keys.right = true;
      event.preventDefault();
      break;
    case 'Enter':
    case ' ':
      pressStart();
      event.preventDefault();
      break;
    case 'r':
    case 'R':
      if (game.phase === PHASE.OVER) pressStart();
      break;
    case 'p':
    case 'P':
      if (game.phase === PHASE.PLAYING || game.phase === PHASE.WORD_DONE) {
        game.paused = !game.paused;
      }
      break;
    case 'm':
    case 'M':
      game.muted = !game.muted;
      break;
    default:
      break;
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') game.keys.left = false;
  if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') game.keys.right = false;
});
canvas.addEventListener('mousemove', (event) => {
  game.basketTarget = canvasX(event.clientX);
});
canvas.addEventListener('mouseleave', () => {
  game.basketTarget = null;
});
canvas.addEventListener('click', pressStart);

// --- frame loop ------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(game, dt);
  sounds();
  render(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
