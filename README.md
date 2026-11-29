# Bit Shift Tac Toe

Tic-tac-toe with binary digits, row/column bit shifts and balanced-ternary conversion.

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
```

Script order: `params.js` → `sound.js` → `engine.js` → `ai.js` → `game.js`. They share globals (`PARAMS`, `Sound`, `Engine`, `AI`). Tone.js loads from jsDelivr; without it the game runs silently.
