// Wordfall rendering: every pixel the player sees, drawn on one canvas.
// The renderer only reads the game object and a 2D context, so the same
// code draws in a browser and in the screenshot harness.
import { BASKET, COLOURS, LETTER, VIEW } from './config.js';
import { PHASE, nextNeededLetter } from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function sky(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLOURS.skyTop);
  grad.addColorStop(0.55, COLOURS.skyMid);
  grad.addColorStop(0.85, COLOURS.skyLow);
  grad.addColorStop(1, COLOURS.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Stars, placed by a fixed hash so they never twinkle between frames.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 137.5 + 31) % VIEW.width;
    const y = ((i * 89.3 + 17) % 260);
    const r = (i % 3) * 0.5 + 0.7;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // A low sun and two dusk hills for the horizon.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(798, 470, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a1c56';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(240, 440, 520, 520);
  ctx.quadraticCurveTo(760, 580, 960, 500);
  ctx.lineTo(960, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();
}

function tile(ctx, letter, x, y, opts = {}) {
  const size = LETTER.size;
  const wobble = opts.wobble ? Math.sin(opts.wobble) * 3 : 0;
  ctx.save();
  ctx.translate(x + wobble, y);
  ctx.fillStyle = opts.face ?? COLOURS.tileFace;
  roundRect(ctx, 0, 0, size, size, 9);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = opts.edge ?? COLOURS.tileEdge;
  ctx.stroke();
  ctx.fillStyle = opts.ink ?? COLOURS.tileEdge;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, size / 2, size / 2 + 1);
  ctx.restore();
}

function basket(ctx, game) {
  const x = game.basketX;
  const y = BASKET.y;
  ctx.save();
  if (game.flash > 0) {
    ctx.shadowColor = '#37d67a';
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = COLOURS.basket;
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.lineTo(x + BASKET.width - 4, y);
  ctx.lineTo(x + BASKET.width - 14, y + BASKET.height);
  ctx.lineTo(x + 14, y + BASKET.height);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOURS.basketEdge;
  ctx.stroke();
  // Weave lines on the basket.
  ctx.strokeStyle = 'rgba(122, 74, 18, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 9);
  ctx.lineTo(x + BASKET.width - 10, y + 9);
  ctx.moveTo(x + 16, y + 18);
  ctx.lineTo(x + BASKET.width - 16, y + 18);
  ctx.stroke();
  ctx.restore();
}

function hud(ctx, game) {
  const g = game;
  ctx.save();
  ctx.textBaseline = 'middle';
  // Score, left.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${g.score}`, 20, 30);
  // Combo, under the score.
  if (g.combo >= 2) {
    ctx.fillStyle = COLOURS.accent;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`Combo x${g.combo}`, 20, 58);
  }
  // Level, right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`Word ${g.wordsDone + 1}  ·  Level ${g.level}`, VIEW.width - 20, 30);
  // Hearts, right under the level.
  for (let i = 0; i < 3; i++) {
    const hx = VIEW.width - 34 - i * 32;
    ctx.font = '22px sans-serif';
    ctx.fillStyle = i < g.hearts ? '#ff5d7a' : 'rgba(255,255,255,0.25)';
    ctx.fillText('♥', hx, 60);
  }

  // The target word as blanks, centred, with the clue beneath it. Hidden
  // once the game is over, so the end panel sits on a clean sky.
  if (g.target && (g.phase === PHASE.PLAYING || g.phase === PHASE.WORD_DONE)) {
    const word = g.target.word;
    const boxW = 44;
    const gap = 8;
    const total = word.length * boxW + (word.length - 1) * gap;
    let x = (VIEW.width - total) / 2;
    const y = 84;
    ctx.font = 'bold 30px sans-serif';
    for (let i = 0; i < word.length; i++) {
      const filled = i < g.filled;
      ctx.fillStyle = filled ? COLOURS.tileGood : 'rgba(255,255,255,0.16)';
      roundRect(ctx, x, y, boxW, 44, 8);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = filled ? '#0d3d24' : 'rgba(255,255,255,0.5)';
      ctx.stroke();
      if (filled) {
        ctx.fillStyle = '#0d3d24';
        ctx.textAlign = 'center';
        ctx.fillText(word[i], x + boxW / 2, y + 23);
      } else if (i === g.filled) {
        // The next letter the rain must bring: a gentle hint.
        ctx.fillStyle = 'rgba(255,209,102,0.9)';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NEXT', x + boxW / 2, y + 58);
        ctx.font = 'bold 30px sans-serif';
      }
      x += boxW + gap;
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'italic 19px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`“${g.target.clue}”`, VIEW.width / 2, 168);
    const next = nextNeededLetter(g);
    if (next) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '16px sans-serif';
      ctx.fillText(`Catch the ${next} next — in order!`, VIEW.width / 2, 192);
    }
  }

  // The tray: the last letters caught, green for good, red for duds.
  if (g.tray.length > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '14px sans-serif';
    ctx.fillText('Caught:', 20, VIEW.height - 46);
    let tx = 84;
    for (const caught of g.tray.slice(-10)) {
      ctx.fillStyle = caught.good ? COLOURS.tileGood : COLOURS.tileBad;
      roundRect(ctx, tx, VIEW.height - 62, 26, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#241640';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(caught.letter, tx + 13, VIEW.height - 48);
      tx += 32;
    }
  }
  ctx.restore();
}

function banner(ctx, game) {
  if (!game.banner || game.time >= game.banner.until) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 10, 46, 0.78)';
  roundRect(ctx, VIEW.width / 2 - 260, 220, 520, 96, 16);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOURS.accent;
  ctx.stroke();
  ctx.fillStyle = COLOURS.accent;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(game.banner.text, VIEW.width / 2, 258);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(game.banner.sub, VIEW.width / 2, 292);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.stroke();
  ctx.restore();
}

function titleScreen(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('WORDFALL', VIEW.width / 2, 150);
  ctx.fillStyle = COLOURS.accent;
  ctx.font = 'italic 26px sans-serif';
  ctx.fillText('Catch the rain. Spell the word.', VIEW.width / 2, 192);

  panel(ctx, 180, 226, 600, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('HOW TO PLAY', VIEW.width / 2, 260);
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '1.  Move the basket with ← → or the mouse.',
    '2.  Catch the letters of the word — in order.',
    '3.  A wrong letter breaks your combo.',
    '4.  Let a needed letter hit the ground: lose a heart.',
    '     Three hearts gone, and the rain wins.',
  ];
  let y = 292;
  for (const line of lines) {
    ctx.fillText(line, 214, y);
    y += 30;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.accent;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press ENTER or click to play', VIEW.width / 2, 486);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '16px sans-serif';
  ctx.fillText('P pauses · M mutes · R restarts after game over', VIEW.width / 2, 518);
  ctx.restore();
}

function overScreen(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(16, 6, 36, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 210, 130, 540, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8d8d';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('THE RAIN WINS', VIEW.width / 2, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Final score: ${game.score}`, VIEW.width / 2, 252);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Words completed: ${game.wordsDone}`, VIEW.width / 2, 296);
  ctx.fillText(`Best combo: x${game.bestCombo}`, VIEW.width / 2, 328);
  ctx.fillText(`Longest word: ${game.longestWord || '—'} letters`, VIEW.width / 2, 360);
  ctx.fillStyle = COLOURS.accent;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R or click to play again', VIEW.width / 2, 420);
  ctx.restore();
}

function pauseScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(16, 6, 36, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
  ctx.font = '20px sans-serif';
  ctx.fillText('Press P to carry on', VIEW.width / 2, VIEW.height / 2 + 40);
  ctx.restore();
}

function particles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function floats(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px sans-serif';
  for (const f of game.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// The one entry point: draw the whole game for this frame.
export function render(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const mag = Math.min(7, game.shake / 24);
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  sky(ctx, game);

  if (game.phase === PHASE.TITLE) {
    titleScreen(ctx, game);
    ctx.restore();
    return;
  }

  for (const t of game.letters) {
    if (t.caught) continue;
    tile(ctx, t.letter, t.x, t.y, { wobble: t.wobble });
  }
  basket(ctx, game);
  particles(ctx, game);
  floats(ctx, game);
  hud(ctx, game);
  banner(ctx, game);
  if (game.phase === PHASE.OVER) overScreen(ctx, game);
  if (game.paused) pauseScreen(ctx);
  ctx.restore();
}
