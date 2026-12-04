# Wordfall — catch the rain, spell the word

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/dikafebrianyanto-a11y/word-game-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/dikafebrianyanto-a11y/word-game-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A complete, original word game for the make.fun
**u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01** bounty.
Letters rain from a dusk sky and you catch them in a basket — in the order
the word needs them. No commercial names, art or music: the words, the
clues, the dusk palette and the sounds are all made for this game.

## The game

Each round hides one word behind blanks, with a clue underneath it:
*"The sky turns gold as day ends"* — SUNSET. Letters rain down the screen.
Slide the basket under the falling letters and catch them in order: the
next letter the word needs fills a blank and scores, with a combo that
grows on every good catch. Catch a wrong letter and the combo breaks. Let
a needed letter hit the ground and you lose a heart — three hearts gone
and the rain wins.

Finish a word for a bonus and the next one is longer and the rain falls
faster. The bank holds over a hundred words, from SUN to STRAWBERRY, and
no word repeats inside a game.

## Controls

| Input | Does |
| --- | --- |
| ← → or A / D | Slide the basket |
| Mouse | The basket follows the cursor |
| Enter / Space / Click | Start, and restart after game over |
| R | Restart after game over |
| P | Pause |
| M | Mute the sounds |

## Play it

Serve `game/` with any static server and open `game/index.html` in a
desktop browser — no install, no network:

```sh
node serve.ts
# open http://localhost:8080
```

Sounds are synthesized in the browser with WebAudio; there are no audio
files and no requests leave the page.

## How it is built

| File | Job |
| --- | --- |
| `game/index.html` | The page: canvas, styles, module entry |
| `game/src/main.js` | Boot, input, frame loop, sounds |
| `game/src/state.js` | The state machine: rounds, rain, catches, hearts |
| `game/src/render.js` | Every pixel: sky, tiles, basket, HUD, screens |
| `game/src/wordlist.js` | The word bank and its clues |
| `game/src/shots.js` | The three staged scenes for the screenshots |
| `game/src/rng.js` | Seeded random, so shots and replays repeat |
| `game/src/config.js` | Every tuning number in one place |
| `main.ts` | Hands the game in: copies `game/` + `screenshots/`, writes `dossier.json` |

`screenshots/` holds three real renders of the game's own code: the title
screen, a round in progress, and the end of a game.

## License

MIT — see `LICENSE`.
