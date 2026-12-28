# Bit Shift Tac Toe

Tic-tac-toe with binary digits, row/column bit shifts and balanced-ternary conversion.

## Run it

There is nothing to install or build. From the project folder, start a local server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly also works, but the digits fall back to plain text.

## Code structure

```
index.html          markup, panels, rules text; loads scripts in order
css/style.css       all styles; color tokens and light/dark themes at the top
js/params.js        PARAMS: AI difficulty, animation timing, sprite sheet layout, board art
js/sound.js         Sound: Tone.js audio driven by hooks from game.js; tuning in SOUND_PARAMS
js/engine.js        Engine: game rules as pure functions over plain state (no DOM)
js/ai.js            AI: alpha-beta search over Engine moves
js/ai-worker.js     runs AI off the main thread when served over http
js/game.js          board UI, input, previews, animation, move history, panels, game flow
assets/sprites/     digit sprite sheet (used as a CSS mask; needs http, falls back to text on file://)
assets/board/       hatch line images for light and dark themes
assets/minesweeper.otf.woff2/   the Minesweeper pixel font (CC0) with its readme and license
tools/              balance simulator and art generators (see below)
cover.png           cover image
```

Script order: `params.js` → `sound.js` → `engine.js` → `ai.js` → `game.js`. They share globals (`PARAMS`, `Sound`, `Engine`, `AI`). Tone.js loads from jsDelivr; without it the game runs silently.

## Tools

`tools/simulate.js` plays the AI against itself to check game balance. It needs Node:

```bash
node tools/simulate.js --games 40 --lookahead 3
```

The art scripts rebuild the images in `assets/sprites/` and `assets/board/`. They need Python 3 and a few packages:

```bash
python3 -m venv .venv
.venv/bin/pip install pillow fonttools brotli
.venv/bin/python tools/make_sprites.py
.venv/bin/python tools/make_board.py
```

## License

Code is under the [MIT License](LICENSE). The Minesweeper font is CC0; see its [license](assets/minesweeper.otf.woff2/license.txt).
