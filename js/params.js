// Bit Shift Tac Toe: motion, sprite and board-art tuning, read at startup (times in ms, easings are CSS).

window.PARAMS = {

  ai: {
    difficulty: {easy: 2, hard: 4},   // moves the computer looks ahead at each difficulty (Options window)
    defaultDifficulty: 'easy',
    replyDelay: 500,       // wait before the computer thinks, after your move's animations and sounds finish
  },

  motion: {
    respectReducedMotion: true,   // skip animations when the system asks for reduced motion

    // a placed digit appearing (sprites, when on, play their sheet instead)
    place: {
      duration: 300,
      easing: 'cubic-bezier(.3,.7,.2,1)',
      fromScale: 0.9,
      fromOpacity: 0.35,
      wipe: true,           // reveal left to right; false = scale and fade only
    },

    // every digit in a shifted line slides one cell
    shift: {
      duration: 500,
      easing: 'cubic-bezier(.2,.8,.2,1)',
      overshoot: 0,         // extra cells of travel at the start, e.g. 0.15
    },

    // converted digits drawing in
    convert: {
      duration: 300,
      easing: 'cubic-bezier(.3,.7,.2,1)',
      stagger: 84,          // delay between successive digits
    },

    // orange outline and "3bal" bubble on a just-converted number
    convertMark: {
      duration: 2600,
      hold: 0.55,           // share of the time at full opacity before fading
    },
  },

  // digit sprite sheet (built by tools/make_sprites.py from the Minesweeper font): equal-size frames left to right
  sprites: {
    enabled: true,
    src: 'assets/sprites/digits.png',
    frameWidth: 256,
    frameHeight: 256,
    frames: 4,              // frames per row
    fps: 10,                // frames per second, for placing and converting
    restFrame: -1,          // frame of the place row shown while a digit sits still; -1 = last
    rows: { '0': 0, '1': 1, 'T': 2 },   // placing: 3x3 dots morphing into the glyph
    morphRows: { '1>0': 3, '1>T': 4, '0>T': 5 },   // converting; the opposite morph plays the row backwards
    tint: true,             // use the sheet as a mask filled with the text colour (ink, dim extension, purple while a conversion is hovered, dark theme)
    size: 0.56,             // frame width as a share of the cell size (matches the text digits' font size)
    extSize: 0.44,          // same, in extension cells
    extOpacity: 1,          // extra dimming in extension cells (tint already uses the dim extension colour)
    convertUsesSheet: true, // converted digits play their morphs too
  },

  board: {
    // the # lines over the board and its overflow cells, one png per theme (tools/make_board.py); null = no lines
    hatch: { light: 'assets/board/hatch-light.png', dark: 'assets/board/hatch-dark.png' },
    cellMax: 94,            // largest cell size in px
  },
};
