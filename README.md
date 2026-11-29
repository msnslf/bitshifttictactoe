# Bit Shift Tac Toe

A two-player tic-tac-toe variant for a game jam, played in the browser. Every row and column of the 3×3 board is a binary number that can slide sideways into extension cells and be rewritten in balanced ternary. Player 1 wins with three 1s, Player 0 with three 0s. You can play another person on the same screen or play the computer.

This file is the hand-off document. To continue the project in a new conversation, share this README plus whichever files you want changed (usually `js/engine.js` for rules, `js/game.js` for UI, `js/params.js` / `js/sound.js` for feel).

---

## Running it

- **Quickest:** open `index.html` in a browser. Everything works, but the computer's thinking runs on the main thread, so the page can pause briefly on Hard (look-ahead 4).
- **Recommended:** serve the folder, so the computer thinks in a background worker:
  ```
  cd "shift jam"
  python3 -m http.server 8000
  ```
  then open http://localhost:8000.
- **Sound** needs internet the first time (Tone.js loads from jsDelivr) and starts after your first click or key press. That's a browser rule: hover alone can't start audio.
- **Font:** all text uses `assets/minesweeper.otf.woff2/minesweeper.otf.woff2`, loaded locally. Symbols it lacks (arrows, ▼, ·) fall back to a system font.

## Files

| File | What it is |
|---|---|
| `index.html` | Page markup and script order. |
| `css/style.css` | All styles. Color tokens at the top, with light and dark themes. |
| `js/params.js` | **Tuning knobs:** animation timing and easing, sprite-sheet layout, board art, computer reply delay. |
| `js/sound.js` | **All audio.** Receives mouse position, hovered cell and game events from `game.js`, and decides what to play. |
| `js/engine.js` | Game rules as pure functions (no DOM). Also loaded by the worker and the simulator. |
| `js/ai.js` | Computer player (alpha-beta search). |
| `js/ai-worker.js` | Runs `ai.js` off the main thread when served over http. |
| `js/game.js` | Board UI, input, previews, animation playback, history, panels, game flow. |
| `tools/simulate.js` | *(local only, not in the repo)* Balance tester: computer vs computer, reports who wins and how often games stall. |
| `tools/make_sprites.py` | *(local only)* Builds the digit sprite sheet from the Minesweeper font (`python3 tools/make_sprites.py`; needs Pillow, fontTools and brotli). |
| `assets/sprites/digits.png` | Digit sprite sheet (see Sprite sheet layout). Needs the page served over http (CSS masks can't load it from file://). |
| `tools/make_board.py` | *(local only)* Builds the board's hatch images (`python3 tools/make_board.py`; needs Pillow). |
| `assets/board/hatch-dark.png`, `hatch-light.png` | The # lines over the board and its overflow cells: white for the dark theme, ink for the light theme. |

Script load order matters: `params.js` → `sound.js` → `engine.js` → `ai.js` → `game.js`. They share globals (`PARAMS`, `Sound`, `Engine`, `AI`). There are no modules and no build step.

---

## Current rules

**Board.** Columns a, b, c left to right; rows 1, 2, 3 bottom to top. Each row reads left to right and each column top to bottom, so a number's last (lowest) digit is at the right of a row or the bottom of a column. Each side of the board has **3 extension cells** per row or column. Digits pushed off the board wait there; they never count toward wins.

**Digits.** Binary `0`, `1`, and balanced-ternary digits `0`, `1`, `T` (T = −1). Ternary 0s and 1s look the same as binary ones. Internally they're stored as codes: 0, 1 binary; 2, 3, 4 = ternary 0, 1, T.

**Numbers.** A number is a run of adjacent digits in one row or column, extension cells included, ending at an empty cell or the end of the line. One line can hold several numbers.

**Turn order.** Against the computer, you are Player 1 and move first; the computer is always Player 0. In two-player mode, Player 0 moves first. The board starts empty.

**On your turn, do one of:**
1. **Place** your own digit in an empty board cell (click the cell).
2. **Shift** a row or column one cell (hover it and click an arrow). Every digit in that line moves, extension digits included, gaps preserved. Rules:
   - The line must have at least one digit on the board.
   - A digit pushed past the 3rd extension cell is discarded.
   - You can't make a move that recreates the position from before your opponent's last move (no immediate undo).
   - You can't make a move that changes nothing.
3. **Convert** a number to balanced ternary (click its last digit, then pick the number in the Info panel). The number's binary value is rewritten in balanced ternary, ending in the same cell. If the result is shorter, the leading cells become empty (no padding). Not allowed if the number:
   - has fewer than 2 digits;
   - contains a T (ternary 0s and 1s are fine, and read as binary);
   - has a value of 0 (e.g. `00`).
4. **Convert back to binary**, only when all 9 board cells are full: click the last digit of a number with a T in it and choose it.

**Winning.** Three of your digit in a row, column or diagonal on the board. Ternary 0s and 1s count; T counts for nobody.
- **Tie:** one move completes both a 0-line and a 1-line.
- **Draw:** no legal moves remain.

## Interface behavior

- **Hover a row or column:** shows its two shift arrows. They sit just outside the line's digits, always in extension cells. A greyed-out arrow is a blocked shift; hovering it puts the reason in the Info panel.
- **Shift previews:** none. Shifts only animate once they're made.
- **Click a digit:** the Info panel (bottom left) lists the numbers ending there.
- **Conversion calculator:** the lower half of the Info panel has Binary and Balanced ternary boxes under a heading you can click to collapse or expand it. It collapses on its own whenever the Info panel is showing something (a selected digit's conversions, a preview, a hovered move) and stays closed until you open it again. The arrow points down when it's open and up when it's closed. Type in one (0/1, or 1/0/T) and the other shows the same value; selecting either box clears both. A balanced-ternary number can be negative, so binary shows a minus sign then.
  - Hovering an option colours the digits of the number it would convert purple. The digits stay as they are until you click; the Info panel describes the result. Nothing stays purple after the conversion.
  - After converting, an orange outline and a "3bal" bubble mark the new number, then fade.
- **Move history (bottom right):** hovering an entry shows the board as it was right after that move.
- **Top-right panel:** whose turn it is, and New game.
- **Click or right-click a move in the Moves list → Revert:** undoes that move and every move after it. Against the computer it goes back to your turn.
- **Options (top left, under How to play):** a full-screen window with Play mode (Computer or 2 players; changing it starts a new game), Difficulty (Easy = 2-move look-ahead, Hard = 4; set in `PARAMS.ai.difficulty`, greyed out in 2-player mode) and Sound on/off. How to play opens the same way. Both are cards over the blurred board; Esc, Done or a click outside the card closes them.
- **"How to play" (top left):** an intro, the four moves, conversion details, math disclaimers and math help, written as HTML in `index.html` (`.rulesbody`). The text scrolls inside the card; the heading and Done stay in place.
- **Narrow screens:** below 820px the four corner panels stack above and below the board.

## Tuning motion and sprites: `js/params.js`

- `motion.place`, `motion.shift`, `motion.convert`: duration, easing, scale and fade, wipe, overshoot, stagger.
- `motion.convertMark`: how long the orange outline and "3bal" bubble stay, and when they start fading.
- `ai.replyDelay`: pause before the computer moves, counted from when your move's animations and sounds have finished (so a shift, with its strums, waits longer than a placement).
- `sprites`: on (`enabled: true`); set it to `false` to draw digits as text again.

**Sprite sheet layout** (`assets/sprites/digits.png`, built by `tools/make_sprites.py` from the Minesweeper font's own pixels)
- **Frames:** 4 per row, 256×256 each, left to right (`frameWidth`, `frameHeight`, `frames`). One font pixel = 16 sheet pixels.
- **Rows 0–2, placing** `0`, `1`, `T` (`rows`): a 3×3 "pixel" image with 5 of the 9 squares filled (corners and centre) morphs pixel by pixel into the glyph. The last frame (`restFrame`) is the resting digit.
- **Rows 3–5, converting** `1>0`, `1>T`, `0>T` (`morphRows`): one glyph morphs pixel by pixel into the other. A cell going the opposite way (0→1, T→1, T→0) plays the row backwards. A cell keeping its glyph only changes colour; a cell a shorter result leaves empty plays its place row backwards and disappears; a cell a longer result adds plays its place row.
- **Speed:** `fps` (10 now, so each 4-frame morph takes 0.4 s). Converted cells start `motion.convert.stagger` ms apart.
- **Colour:** with `tint: true` the sheet is a mask filled with the digit's text colour, so dim extension digits, the purple of a hovered conversion, the orange "changed" colour and the dark theme all work from one sheet. `tint: false` paints the sheet's own ink.
- **Size:** the frame width matches the text digits' font size (`size` 0.56 of a cell on the board, `extSize` 0.44 in extension cells, rounded down to 8px), so sprites and text digits are the same size and stay sharp.
- **Serve the page:** browsers block CSS masks loaded from a file, so with `tint: true` the sprites only show when the game is served (http://localhost:8000). Opened from `index.html` directly, the game falls back to text digits and says so in the browser console. (The board's hatch is a plain image and works either way.)

**Board art**
- **Board:** one filled square behind the 3×3 cells, coloured `--board` in `style.css` (white in the light theme, `#283040` in the dark one).
- **Overflow cells:** no boxes of their own. The hatch marks them: the board's # lines run on through the 3 overflow cells on each side, so each arm is split in one direction only (rows in the left and right arms, columns in the top and bottom ones).
- **Hatch:** `board.hatch` gives one png per theme (`hatch-light.png` ink lines, `hatch-dark.png` white lines), stretched over the whole 9×9-cell plus shape and switched with the theme in CSS. Plain images, so they work without a server. Each cell is 28 pixels (about one pixel of the digits) and the 1-pixel lines are centred on the cell boundaries. The lines are solid across the board and break up more and more toward the outer edge: gaps open more often and pixels get knocked sideways. Tune `SOLID`, `BREAK` and `SEED` in `tools/make_board.py` and re-run it; it writes both pngs. `hatch: null` turns the lines off.
- `board.cellMax` caps the cell size (94px now). In the wide layout cells also shrink to fit the window height, so the whole game fits without scrolling (`--cs-h` in style.css). The nine cells span the full width; each corner panel fills a 3x3 corner, flush with the outside edges of the extension cells and 10px from the arms (`--pm` in style.css).

Animation code lives in `game.js`: `setDigit()` (draws a digit as text or a sprite), `drawIn()`, `slide()`, `animateMove()`. Animations use the Web Animations API and skip themselves when the system asks for reduced motion.

## Sound: `js/sound.js`

`game.js` calls these hooks; `sound.js` decides what plays.

- `Sound.pointer(info)` / `Sound.enter(info)` / `Sound.leave()`: mouse moves over the grid, entering a new cell or arrow, leaving the grid. `info` has the mouse position (`x`, `y` in px; `gx`, `gy` in grid cells), `zone`, `digit`, `cell` and `at(gr, gc)` for neighbouring cells.
- `Sound.hoverControl(kind, n, total)`: hovering a conversion option (`'convert-option'`), move-history entry `n` of `total` (`'history'`), or a panel button or calculator control (`'button'`: New game, How to play, Options, the buttons in those windows, the calculator heading and boxes).
- `Sound.action(evt)`: `place`, `shift` (returns how long the slide waits), `convert` and `unconvert` (with the number's cells), `blocked`, `select`.
- `Sound.result({outcome, cells})` (`'win'` with the winning cells, or `'tie'`) and `Sound.lose({cells})`.
- `Sound.board({full, won, transpose})`: on every render; opens the delay on a full board or a win and sets the transposition.
- **Output EQ:** `SOUND_PARAMS.masterEq` is a high shelf on the whole output (every sound, woodblocks included): 10 kHz, −4 dB.
- `Sound.busyMs()`: how long until the last move sound ends; the computer waits for it.

All tuning is in `window.SOUND_PARAMS` at the top of `sound.js`. Every volume is in `levels`.

- **Hovering a digit (1, 0 or T):** entering a cell fast (`hover.speedThreshold`, px/s) plays the digit's pluck (`pluckSynth`, Tone.FMSynth options pasteable from the Tone.js example). Entering slowly, or staying `sustainAfter` ms after a pluck, plays a held sine (`sustain`) that pans with the mouse's left-right position in the cell (`hover.panWidth`), bends with its up-down position (top up; `bendRange`, `deadZone`), fades toward the top and bottom edges (`edgeLevel`) and crossfades with neighbouring digits (`crossfadePercent`). Plucks pan by digit at half width (`hover.pluckPan`): 1s left, 0s right, Ts centre; shift and conversion tones use the full `pan`.
- **Speed filter:** hover plucks and held notes go through a low-pass following the average mouse speed over the last 0.5 s: 300 Hz when crawling a cell every 0.5 s, up to 15 kHz when crossing the grid in 0.5 s (`hoverFilter`).
- **Idle fade:** after 3 s without movement, held notes fade out over 5 s (`hover.idleAfter`, `idleFade`).
- **Reverb** on held notes and the shift strum (`heldReverb`). Clicking a cell keeps the held note out until the mouse moves to another cell.
- **Pitches:** each board cell has a MIDI pitch (`cellNotes`, per column bottom to top); extension cells use the nearest board cell. Each shift right or up raises every pitch a fifth (`transposeUp`), left or down lowers it a fourth (`transposeDown`), except that a shift that would put any cell above MIDI 108 goes down instead, and one that would put any cell below 50 goes up instead (`transposeMax`, `transposeMin`). It follows the move history, so Revert and New game undo it.
- **Placing a digit:** the cell's pluck, unfiltered.
- **Shifting:** each occupied cell in the line plays its held tone (`shiftStrum.rateMs` apart; the slide starts with the last one), then bends to its new cell and pitch. The shift and conversion sounds last 70% of the slide (`length`) and play 6 dB under the held level (`levels.strum`).
- **Conversions:** the number's cells play their held tones together, dip a whole step (`shiftStrum.convertBend`) and come back up.
- **Delay:** the mix is dry until all 9 board cells are full, then opens to `delay.blendWhenFull`, right before the filling move's sound.
- **Woodblocks** (dry): clicking buttons and digits, and a soft tick for hovering empty cells, arrows, conversion options and move history, with random pitch (`pitchJitter`; move-history ticks instead step down a semitone per move back from the most recent, `historyStep`), panning by column (`panWidth`) and a fade toward the outer extension cells (`extOuterLevel`).
- **Game end:** a win (either player in two-player games) plucks the winning three cells together and opens the delay. Losing to the computer arpeggiates its three cells from highest to lowest, then again an octave lower for each extra octave (`gameEnd.arp_rate` ms apart, `num_octaves`).
- **Placeholders still to replace:** tie, blocked arrows, discarded digits.

## Computer player

Alpha-beta search to the chosen look-ahead. At the leaves it scores open lines: +10 for two of its digits with the third cell open, +1 for one; the opponent's lines score −12 and −1. Lines containing a T count for nobody. It uses `Engine.playRaw` to play moves during search. It doesn't value conversions or extension cells strategically beyond what the search sees.

---

## Design history (what was tried, and why things are the way they are)

Earlier versions, in order:
1. Base-10 digits shifting down through bases to binary.
2. Balanced ternary down to binary.
3. Pure binary.
4. The current "binary with conversions to balanced ternary".

Ideas tested by simulation and dropped. Results are from computer-vs-computer runs, 40–80 games each, with 2- and 3-move look-ahead:
- **Placing your opponent's digit:** it never scored better than another move, so placing only your own digit is now the rule.
- **Padding conversions with 0s:** it hands Player 0 a big edge. Padding only Player 1's conversions has the same effect; padding only Player 0's changes nothing. Unpadded conversion is how Player 1 strips 0s.
- **A T in the center at start:** the fairest balance of 0s vs 1s with ternary conversion (second mover won 33% of decisive games, 1s won 53%). Removed from the code; it was one line in `Engine.newGame`.
- **Shifts adding a 0** (multiply by 2), whether to every number or only on-board ones: Player 0 wins almost everything.
- **Base-10 conversion:** about 50/50 with imperfect play, but the strong first player still dominated. A 9 in the center helped the second mover (40%) but favored 0s.
- **Clear-all-extension-cells move:** barely used, didn't help.
- **Delete a T on a full board:** didn't reduce stalling; replaced by converting back to binary.
- **Converting ternary back to binary on a full board:** no help.
- **Wiping a line when a digit reaches the outer extension cell, plus resetting a full board:** made stalling much worse.

**Known open problems**
1. **Going first is a big advantage** with strong play. With an empty start, the second player wins under 20% of decisive games.
2. **Careful play stalls.** 2-move look-ahead players hit the move cap in about 60% of games. Stalls happen mostly on open boards, as lines get shifted back and forth.

Ideas not yet tried: a draw on the third repetition of a position; banning shifting a line straight back the way it last moved; a weaker first turn (placement only, or the second player moves twice on their first turn). Use `tools/simulate.js` to test any rule change:

```
node tools/simulate.js --games 40 --lookahead 3
node tools/simulate.js --games 60 --lookahead 2 --random 0.15
```

## Next steps already planned

- Replace the placeholder sounds in `sound.js`, possibly with samples.
- Later: a full-screen layout. The corner panels are already placed in the board grid's empty corners, to make that easier.
