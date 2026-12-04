// Wordfall state: everything the game is, in one plain object, so a
// screenshot, a test or a replay can build it, hold it and read it back.
//
// The loop: a target word is chosen with a clue. Letters rain from the
// sky. The player slides a basket along the bottom and catches them. The
// next letter the word needs, caught in order, fills a blank and scores;
// any other letter is a dud that breaks the combo; a needed letter that
// hits the ground costs a heart. Three hearts gone ends the game.
import { BASKET, LETTER, RULES, VIEW } from './config.js';
import { pick, shuffle } from './rng.js';
import { DECOY_LETTERS, wordsOfLength } from './wordlist.js';

export const PHASE = {
  TITLE: 'title',
  PLAYING: 'playing',
  WORD_DONE: 'word-done',
  OVER: 'over',
};

export function targetLengthForLevel(level) {
  return Math.min(3 + Math.floor((level - 1) / 2), 10);
}

export function createGame(rng) {
  return {
    rng,
    phase: PHASE.TITLE,
    level: 1,
    score: 0,
    combo: 0,
    bestCombo: 0,
    hearts: RULES.hearts,
    wordsDone: 0,
    longestWord: 0,
    basketX: (VIEW.width - BASKET.width) / 2,
    basketTarget: null, // mouse x, when the mouse is steering
    keys: { left: false, right: false },
    letters: [], // falling tiles: { letter, x, y, speed, needed, wobble, caught }
    deck: [], // letters still to drop this round, in drop order
    spawnIn: 0.6,
    target: null, // { word, clue }
    filled: 0, // letters of the target caught in order
    usedWords: [],
    tray: [], // last caught letters: { letter, good }
    banner: null, // { text, sub, until }
    flash: 0, // ms left of the catch flash
    shake: 0, // ms left of the dud shake
    particles: [], // { x, y, vx, vy, life, maxLife, colour, size }
    floats: [], // { x, y, text, life, maxLife, colour }
    time: 0,
    paused: false,
    muted: false,
    overAt: 0,
  };
}

// --- round setup -----------------------------------------------------------

function chooseWord(game) {
  const length = targetLengthForLevel(game.level);
  let pool = wordsOfLength(length).filter((w) => !game.usedWords.includes(w.word));
  if (pool.length === 0) {
    // Every word of this length played: fall back to any unused word.
    pool = [];
    for (let len = 3; len <= 10; len++) {
      for (const w of wordsOfLength(len)) {
        if (!game.usedWords.includes(w.word)) pool.push(w);
      }
    }
  }
  if (pool.length === 0) pool = wordsOfLength(length); // bank exhausted: replay
  return pick(game.rng, pool);
}

// Build the drop deck for a round: the letters the word still needs, in
// order, with decoys shuffled between them, so the next needed letter is
// never more than a couple of drops away.
function buildDeck(game) {
  const needed = game.target.word.slice(game.filled).split('');
  const deck = [];
  for (const letter of needed) {
    deck.push(letter);
    for (let i = 0; i < LETTER.decoysPerNeeded; i++) {
      let decoy = pick(game.rng, DECOY_LETTERS);
      let guard = 0;
      while (decoy === letter && guard < 8) {
        decoy = pick(game.rng, DECOY_LETTERS);
        guard++;
      }
      deck.push(decoy);
    }
  }
  return shuffle(game.rng, deck);
}

export function startRound(game) {
  game.target = chooseWord(game);
  game.usedWords.push(game.target.word);
  game.filled = 0;
  game.deck = buildDeck(game);
  game.letters = [];
  game.spawnIn = 0.4;
}

export function startGame(game) {
  game.phase = PHASE.PLAYING;
  game.level = 1;
  game.score = 0;
  game.combo = 0;
  game.bestCombo = 0;
  game.hearts = RULES.hearts;
  game.wordsDone = 0;
  game.longestWord = 0;
  game.usedWords = [];
  game.tray = [];
  game.banner = null;
  game.particles = [];
  game.floats = [];
  game.paused = false;
  startRound(game);
}

// --- play ------------------------------------------------------------------

export function fallSpeed(game) {
  return LETTER.baseFall + LETTER.fallPerLevel * (game.level - 1);
}

export function spawnEvery(game) {
  return Math.max(
    LETTER.spawnEvery - LETTER.spawnFasterPerLevel * (game.level - 1),
    LETTER.spawnMin,
  );
}

function spawnLetter(game) {
  if (game.deck.length === 0) game.deck = buildDeck(game);
  const letter = game.deck.shift();
  const needed = letter === game.target.word[game.filled];
  game.letters.push({
    letter,
    x: 24 + game.rng() * (VIEW.width - 48 - LETTER.size),
    y: -LETTER.size,
    speed: fallSpeed(game) * (0.9 + game.rng() * 0.25),
    needed,
    wobble: game.rng() * Math.PI * 2,
    caught: false,
  });
}

function burst(game, x, y, colour, count) {
  for (let i = 0; i < count; i++) {
    const angle = game.rng() * Math.PI * 2;
    const speed = 60 + game.rng() * 160;
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.6,
      maxLife: 0.6,
      colour,
      size: 3 + game.rng() * 4,
    });
  }
}

function floatText(game, x, y, text, colour) {
  game.floats.push({ x, y, text, life: 0.9, maxLife: 0.9, colour });
}

function catchLetter(game, tile) {
  tile.caught = true;
  const bx = tile.x + LETTER.size / 2;
  const by = BASKET.y + BASKET.height / 2;
  if (tile.needed && tile.letter === game.target.word[game.filled]) {
    game.filled++;
    game.combo = Math.min(game.combo + 1, RULES.comboCap);
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    const points = RULES.letterPoints * game.combo;
    game.score += points;
    game.tray.push({ letter: tile.letter, good: true });
    game.flash = RULES.catchFlashMs;
    burst(game, bx, by, '#37d67a', 10);
    floatText(game, bx, by - 30, `+${points}`, '#37d67a');
    if (game.filled >= game.target.word.length) completeWord(game);
  } else {
    game.combo = 0;
    game.tray.push({ letter: tile.letter, good: false });
    game.shake = 160;
    burst(game, bx, by, '#ff5d5d', 6);
    floatText(game, bx, by - 30, 'dud', '#ff5d5d');
  }
  if (game.tray.length > 10) game.tray.shift();
}

function completeWord(game) {
  const bonus = RULES.wordBonusBase + RULES.wordBonusPerLetter * game.target.word.length;
  game.score += bonus;
  game.wordsDone++;
  game.longestWord = Math.max(game.longestWord, game.target.word.length);
  game.banner = {
    text: `${game.target.word} — complete!`,
    sub: `Word bonus +${bonus}`,
    until: game.time + RULES.completeBannerMs / 1000,
  };
  burst(game, VIEW.width / 2, 220, '#ffd166', 26);
  burst(game, VIEW.width / 2, 220, '#37d67a', 18);
  game.phase = PHASE.WORD_DONE;
}

function missLetter(game, tile) {
  tile.caught = true;
  game.hearts--;
  game.combo = 0;
  game.shake = 220;
  burst(game, tile.x + LETTER.size / 2, VIEW.height - 30, '#ff5d5d', 8);
  floatText(game, tile.x + LETTER.size / 2, VIEW.height - 70, 'missed!', '#ff5d5d');
  if (game.hearts <= 0) {
    game.phase = PHASE.OVER;
    game.overAt = game.time;
  } else {
    // The missed letter goes back into the deck so the word stays finishable.
    game.deck.splice(Math.floor(game.rng() * (game.deck.length + 1)), 0, tile.letter);
  }
}

export function nextNeededLetter(game) {
  if (!game.target) return null;
  return game.target.word[game.filled] ?? null;
}

// One simulation step, dt in seconds. Pure logic: no canvas, no DOM.
export function step(game, dt) {
  game.time += dt;
  if (game.phase !== PHASE.PLAYING && game.phase !== PHASE.WORD_DONE) {
    updateEffects(game, dt);
    return;
  }
  if (game.paused) return;

  if (game.phase === PHASE.WORD_DONE) {
    if (game.time >= (game.banner?.until ?? 0)) {
      game.level++;
      game.phase = PHASE.PLAYING;
      startRound(game);
    }
    updateEffects(game, dt);
    return;
  }

  // Basket steering: mouse target wins, else keyboard.
  if (game.basketTarget !== null) {
    const want = game.basketTarget - BASKET.width / 2;
    const diff = want - game.basketX;
    const maxMove = BASKET.speed * 1.6 * dt;
    game.basketX += Math.max(-maxMove, Math.min(maxMove, diff));
  } else {
    if (game.keys.left) game.basketX -= BASKET.speed * dt;
    if (game.keys.right) game.basketX += BASKET.speed * dt;
  }
  game.basketX = Math.max(0, Math.min(VIEW.width - BASKET.width, game.basketX));

  // Rain.
  game.spawnIn -= dt;
  if (game.spawnIn <= 0) {
    spawnLetter(game);
    game.spawnIn = spawnEvery(game);
  }

  const basketTop = BASKET.y;
  const basketLeft = game.basketX;
  const basketRight = game.basketX + BASKET.width;
  for (const tile of game.letters) {
    if (tile.caught) continue;
    tile.y += tile.speed * dt;
    tile.wobble += dt * 3;
    const cx = tile.x + LETTER.size / 2;
    const bottom = tile.y + LETTER.size;
    if (bottom >= basketTop && tile.y <= basketTop + BASKET.height) {
      if (cx >= basketLeft - 6 && cx <= basketRight + 6) {
        catchLetter(game, tile);
        continue;
      }
    }
    if (tile.y > VIEW.height - 8) {
      // Only the letter the word needs right now costs a heart; a tile
      // spawned as "needed" that the word has moved past is a decoy now.
      if (tile.letter === game.target.word[game.filled]) missLetter(game, tile);
      else tile.caught = true; // decoys that hit the ground just fade away
    }
  }
  game.letters = game.letters.filter((t) => !t.caught);
  updateEffects(game, dt);
}

function updateEffects(game, dt) {
  if (game.flash > 0) game.flash -= dt * 1000;
  if (game.shake > 0) game.shake -= dt * 1000;
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floats) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  game.floats = game.floats.filter((f) => f.life > 0);
}
