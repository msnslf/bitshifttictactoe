// Bit Shift Tac Toe: all sound. game.js calls the hooks at the bottom; audio starts on the first click or key press.
// Hover info from game.js: x, y (px), zone, digit, gx/gy (grid cells; board = 5-7), at(gr, gc) -> {digit} or null, cell ('row,col').
window.SOUND_PARAMS = {

  // volumes in dB (0 = full, -6 = about half); these override any volume in the pasted synth settings
  levels: {
    master: 0,
    oneHeld: -18,            // 1: held hover note
    onePluck: -15,           // 1: fast hover pluck and placing a 1
    zeroHeld: -18,
    zeroPluck: -15,
    tHeld: -18,
    tPluck: -15,
    strum: -6,               // shift and conversion tones, relative to the digit's held level
    woodblock: -8,           // clicking buttons and digits
    softWoodblock: -30,      // hover ticks
    blocked: -20,            // placeholders
    discard: -14,
    tie: -14,
  },

  // high shelf on the whole output (every sound, woodblocks included)
  masterEq: {
    freq: 10000,             // Hz
    gain: -4,                // dB
  },

  // entering a cell fast plucks; slowly, a held note pans left to right, bends bottom to top, fades and crossfades with neighbours
  hover: {
    speedThreshold: 500,     // px/s: above = pluck, at or below = held note
    speedSmoothing: 0.35,    // 0..1 (1 = no smoothing)
    sustainAfter: 250,       // ms in a cell after a pluck before the held note starts (null = never)
    panWidth: 1,             // held-note pan at the cell's left and right edges
    pluckPan: 0.5,           // share of each digit's pan the plucks use
    deadZone: 1 / 3,         // middle share of the cell (top to bottom) with no bend or fade
    bendSmoothing: 0.02,     // s
    edgeLevel: 0.3,          // level at the cell edge (1 = no fade)
    crossfadePercent: 20,    // crossfade width at each cell edge, % of a cell
    fadeSmoothing: 0.03,     // s
    idleAfter: 3,            // s without movement before held notes fade out
    idleFade: 5,             // s
    idleRecover: 0.3,        // s to come back if the mouse moves mid-fade
  },

  // low-pass on hover plucks and held notes from the average mouse speed (cells/s) over `window` s
  hoverFilter: {
    slowSpeed: 2,            // one cell every 0.5 s -> minCutoff
    fastSpeed: 18,           // the whole 9-cell grid in 0.5 s -> maxCutoff
    minCutoff: 600,          // Hz
    maxCutoff: 15000,        // Hz
    window: 0.5,             // s of movement averaged
    glide: 0.5,              // s for the cutoff to sweep the whole range
    rolloff: -24,            // dB/octave: -12, -24, -48 or -96 (read at load)
  },

  voices: {                  // read at load
    pluck: 3,                // pluck voices per digit type (1s, 0s)
    t: 3,                    // pluck voices for Ts
    strum: 4,                // shift strum and conversion voices per digit type
  },

  heldReverb: {              // on held notes and the shift strum
    wet: 0.4,
    decay: 3,                // s
    preDelay: 0.02,          // s
  },

  // per digit: held notes are plain sines with `sustain`; plucks use pluckSynth (Tone.FMSynth options, as from the Tone.js example)
  hoverOne: {
    pan: -1,                 // hard left (plucks use pluckPan of it; held hover notes pan with the mouse)
    octave: 0,
    bendRange: 0.2,          // semitones at the cell edge
    sustain: { attack: 1.3, decay: 0.1, sustain: 1, release: 0.6 },
    pluckHold: 0.08,         // s before the pluck's release
    pluckSynth: {
      harmonicity: 8,
      envelope: { attack: 0, decay: 0.1 },
      modulationEnvelope: { attack: 0, decay: 0.01, sustain: 0 },
      modulationIndex: 50,
    },
  },

  hoverZero: {
    pan: 1,                  // hard right
    octave: 0,
    bendRange: 0.2,
    sustain: { attack: 0.12, decay: 0.25, sustain: 0.2, release: 0.6 },
    pluckHold: 0.08,
    pluckSynth: {
      harmonicity: 4,
      envelope: { decay: 0.05, decayCurve: 'linear', release: 0.2, sustain: 0 },
      modulationEnvelope: { attack: 0, decay: 0.2, release: 2, sustain: 0 },
      modulationIndex: -0.78,
    },
  },

  hoverT: {
    pan: 0,                  // centre
    octave: 0,
    bendRange: 0.2,
    sustain: { attack: 0.5, decay: 0.25, sustain: 0.6, release: 0.6 },
    pluckHold: 0.1,
    pluckSynth: {
      detune: 3,
      harmonicity: 29.1,
      oscillator: { type: 'custom', partials: [0.8434636622299384, 0.31640625] },
      envelope: { decay: 0.05, decayCurve: 'linear', release: 0.2, sustain: 0 },
      modulation: { type: 'square12' },
      modulationEnvelope: { attack: 0, decay: 0.1, release: 2, sustain: 0 },
      modulationIndex: 9.22,
    },
  },

  // MIDI note per board cell, per column bottom to top; extension cells use the nearest board cell
  cellNotes: {
    a: [72, 77, 82],
    b: [79, 84, 89],
    c: [86, 91, 96],
  },
  transposeUp: 7,            // semitones per shift right/up (a fifth); follows the move history
  transposeDown: 5,          // semitones per shift left/down (a fourth)
  transposeMax: 108,         // a shift that would put any cell above this goes down instead
  transposeMin: 50,          // and one that would put any cell below this goes up instead

  // on a shift, each occupied cell in the line plays its held tone, then bends to its new cell and pitch during the slide;
  // converting a number plays its cells' held tones together, dipping convertBend semitones and back over the slide
  shiftStrum: {
    rateMs: 53,              // between tones coming in; the slide starts with the last one
    length: 0.7,             // share of the slide the shift and conversion sounds last
    attack: 0.03,            // s
    bendArrives: 0.5,        // share of the sound at which the bend lands (the conversion dip's lowest point)
    convertBend: 2,          // semitones the conversion dips (a whole step)
  },

  // game end: a win plucks the winning three cells together and opens the delay; losing arpeggiates them down
  gameEnd: {
    arp_rate: 120,           // ms between notes of the losing arpeggio
    num_octaves: 2,          // octaves the arpeggio runs down through (1 = just the three cells)
  },


  // delay on the mix: dry until the board is full, then opens to blendWhenFull
  delay: {
    rate: '8n.',             // seconds or a note value ('8n', '4t')
    feedback: 0.45,
    blendWhenFull: 0.35,     // 0 = dry, 1 = fully wet
    openTime: 0.005,         // s (tiny, so the move that fills the board plays into it)
    closeTime: 0.6,          // s
  },

  woodblock: {               // clicking buttons and digits (dry)
    note: 'A5',
    pitchDecay: 0.006,
    octaves: 1.5,
    decay: 0.07,
    filterFreq: 1800,        // band-pass centre, Hz
    q: 3,
  },
  softWoodblock: {           // hovering empty cells, arrows, conversion options, move history (dry)
    notes: { empty: 'E5', arrow: 'G5', convert: 'C6', history: 'D5', button: 'A5' },   // button: panel buttons and the calculator
    includeEmptyExt: true,   // tick on empty extension cells too
    attack: 0.003,
    pitchDecay: 0.004,
    octaves: 1,
    decay: 0.045,
    filterFreq: 1400,
    q: 2,
    pitchJitter: 1,          // random +/- semitones per tick (not move history, which cascades instead)
    historyStep: -1,         // move-history tick: semitones per move back from the most recent
    panWidth: 1,             // pan by column across the grid (0 = centred)
    extOuterLevel: 0,        // level at the outermost extension cell (1 = no fade)
  },
};

const Sound = (() => {
  const SP = window.SOUND_PARAMS;
  let on = true, ready = false, s = null, full = false;
  const HELD_VOICES = 4;   // per digit type; up to 4 cells overlap at a corner
  const T = () => window.Tone;

  // ------------------------------------------------------------ instruments
  function init(){
    if(s || !T()) return;
    const Tn = T(), d = SP.delay, R = SP.heldReverb, F = SP.hoverFilter;
    // everything reaches the speakers through this shelf, inserted on the output itself
    const masterEq = new Tn.Filter({type: 'highshelf', frequency: SP.masterEq.freq, gain: SP.masterEq.gain, rolloff: -12});
    Tn.getDestination().chain(masterEq);
    Tn.getDestination().volume.value = SP.levels.master;
    const delay = new Tn.FeedbackDelay({delayTime: d.rate, feedback: d.feedback, wet: 0}).toDestination();
    const bus = new Tn.Gain(1).connect(delay);
    const reverb = new Tn.Reverb({decay: R.decay, preDelay: R.preDelay, wet: R.wet}).connect(bus);
    // speed-controlled low-passes: hover plucks, and held notes before the reverb
    const lp = () => new Tn.Filter({type: 'lowpass', frequency: F.minCutoff, rolloff: F.rolloff});
    const lpPluck = lp().connect(bus), lpHeld = lp().connect(reverb);
    const sine = () => new Tn.Synth({oscillator: {type: 'sine'}});

    // per digit type: hover plucks, placement plucks (unfiltered), held hover voices with crossfade gains, shift strum voices
    const voiceType = (p, nPluck) => {
      const pan = new Tn.Panner(p.pan).connect(lpPluck);
      const movePan = new Tn.Panner(p.pan).connect(bus);
      const strumPan = new Tn.Panner(p.pan).connect(reverb);
      const plucks = out => Array.from({length: nPluck}, () => new Tn.FMSynth(p.pluckSynth).connect(out));
      const pool = Array.from({length: HELD_VOICES}, () => { const pan = new Tn.Panner(0).connect(lpHeld), gain = new Tn.Gain(0).connect(pan); return {syn: sine().connect(gain), gain, pan, key: null}; });
      return {pan, movePan, strumPan, pool,
        plucks: plucks(pan), movePlucks: plucks(movePan), strums: Array.from({length: SP.voices.strum}, () => sine().connect(strumPan))};
    };

    const wbFilter = new Tn.Filter({type: 'bandpass', frequency: SP.woodblock.filterFreq, Q: SP.woodblock.q}).toDestination();
    const swbPan = new Tn.Panner(0).toDestination();
    const swbFilter = new Tn.Filter({type: 'bandpass', frequency: SP.softWoodblock.filterFreq, Q: SP.softWoodblock.q}).connect(swbPan);
    const membrane = (p, attack) => new Tn.MembraneSynth({pitchDecay: p.pitchDecay, octaves: p.octaves, oscillator: {type: 'sine'}, envelope: {attack, decay: p.decay, sustain: 0, release: .02}});

    s = {
      delay, reverb, swbPan, lpPluck, lpHeld, wbFilter, swbFilter,
      one: voiceType(SP.hoverOne, SP.voices.pluck),
      zero: voiceType(SP.hoverZero, SP.voices.pluck),
      tee: voiceType(SP.hoverT, SP.voices.t),
      woodblock: membrane(SP.woodblock, .001).connect(wbFilter),
      softWoodblock: membrane(SP.softWoodblock, SP.softWoodblock.attack).connect(swbFilter),
      // placeholders: blocked, discard, tie
      tick: new Tn.Synth({envelope: {attack: .004, decay: .09, sustain: 0, release: .05}}).connect(bus),
      pop: new Tn.NoiseSynth({noise: {type: 'brown'}, envelope: {attack: .001, decay: .14, sustain: 0}}).connect(bus),
    };
    applyDelay(0);
    setInterval(updateFilter, 50);
  }
  async function unlock(){
    if(ready || !on || !T()) return;
    try { await T().start(); init(); ready = true; } catch(e){}
  }
  const ok = () => on && ready && s;
  // hooks do nothing while muted or locked, and never throw into the game
  const safe = f => (...a) => { if(!ok()) return; try { return f(...a); } catch(e){ console.warn('sound', e); } };
  const vol = (node, name, extraDb = 0) => { node.volume.value = SP.levels[name] + extraDb; };

  // ------------------------------------------------------------ delay and transposition (game.js calls board on every render)
  function applyDelay(fade){
    const d = SP.delay, t = fade === undefined ? (full ? d.openTime : d.closeTime) : fade;
    const wet = full ? d.blendWhenFull : 0;
    if(t > 0) s.delay.wet.rampTo(wet, t); else s.delay.wet.value = wet;
  }
  // the delay opens when the board is full or a game has been won
  let shiftDirs = [];   // +1 per shift right/up, -1 per shift left/down, this game
  function board({full: f, won, transpose}){
    shiftDirs = transpose;
    f = f || won;
    if(f === full) return;
    full = f;
    if(s) try { applyDelay(); } catch(e){ console.warn('sound', e); }
  }
  // semitones after the first n shifts: up a fifth or down a fourth, flipped when that would leave transposeMin..transposeMax
  function transposeAt(n){
    const notes = Object.values(SP.cellNotes).flat(), hi = Math.max(...notes), lo = Math.min(...notes);
    let tr = 0;
    for(const d of shiftDirs.slice(0, n)){
      let step = d > 0 ? SP.transposeUp : -SP.transposeDown;
      if(hi + tr + step > SP.transposeMax) step = -SP.transposeDown;
      else if(lo + tr + step < SP.transposeMin) step = SP.transposeUp;
      tr += step;
    }
    return tr;
  }
  const transposeNow = () => transposeAt(shiftDirs.length);
  // MIDI pitch of board cell r (0 = top), c (0 = column a) at a transposition
  const midiFor = (r, c, octave, semis) => SP.cellNotes['abc'[c]][2 - r] + semis + 12 * octave;
  const clamp3 = p => Math.min(2, Math.max(0, p));
  // grid rows/cols 5-7 are the board; extension cells use the nearest board cell
  const noteForGrid = (gr, gc, octave) => T().Frequency(midiFor(clamp3(gr - 5), clamp3(gc - 5), octave, transposeNow()), 'midi');

  // ------------------------------------------------------------ hover filter: average speed in cells/s
  let trail = [];   // recent {t, gx, gy}
  function averageSpeed(){
    const win = SP.hoverFilter.window * 1000, now = performance.now();
    while(trail.length > 1 && trail[1].t < now - win) trail.shift();   // keep one point before the window
    let dist = 0;
    for(let n = 1; n < trail.length; n++) if(trail[n].t >= now - win) dist += Math.hypot(trail[n].gx - trail[n-1].gx, trail[n].gy - trail[n-1].gy);
    return dist / SP.hoverFilter.window;
  }
  // the cutoff moves toward its target at a fixed rate (the whole range takes `glide` s), in pitch rather than Hz
  let cutoffPos = 0;
  function updateFilter(){
    const F = SP.hoverFilter, dt = .05;
    const target = Math.min(1, Math.max(0, (averageSpeed() - F.slowSpeed) / (F.fastSpeed - F.slowSpeed)));
    const step = dt / F.glide;
    cutoffPos += Math.max(-step, Math.min(step, target - cutoffPos));
    const f = F.minCutoff * Math.pow(F.maxCutoff / F.minCutoff, cutoffPos);
    for(const lp of [s.lpPluck, s.lpHeld]) lp.frequency.rampTo(f, dt);
  }

  // ------------------------------------------------------------ mouse speed in px/s (pluck or held note)
  let last = null, speed = 0, primed = false;
  function trackSpeed(info){
    const now = performance.now();
    if(last){
      const v = Math.hypot(info.x - last.x, info.y - last.y) / Math.max(1, now - last.t) * 1000;
      speed = primed ? speed + (v - speed) * SP.hover.speedSmoothing : v;   // the first reading isn't smoothed from 0
      primed = true;
    }
    last = {x: info.x, y: info.y, t: now};
  }

  // ------------------------------------------------------------ helpers
  let lastHoverTime = 0;
  const throttle = ms => { const now = performance.now(); if(now - lastHoverTime < ms) return false; lastHoverTime = now; return true; };
  const isVoiced = d => d === '0' || d === '1' || d === 'T';
  const typeOf = digit => digit === '1' ? {t: s.one, p: SP.hoverOne} : digit === 'T' ? {t: s.tee, p: SP.hoverT} : {t: s.zero, p: SP.hoverZero};
  const allTypes = () => [s.one, s.zero, s.tee];
  const levelName = (p, kind) => (p === SP.hoverOne ? 'one' : p === SP.hoverT ? 't' : 'zero') + kind;   // 'oneHeld', 'tPluck', ...
  function setHeld(syn, p, env, extraDb = 0){
    vol(syn, levelName(p, 'Held'), extraDb);
    Object.assign(syn.envelope, {attack: env.attack, decay: env.decay, sustain: env.sustain, release: env.release});
  }
  // when the last move sound ends, so the computer waits for it
  let busyEnd = 0;
  const busy = t => { if(t > busyEnd) busyEnd = t; };
  // a voice can't start twice at once, so same-instant triggers are spaced 5 ms apart
  const lastStart = {};
  function nextTime(id){ const t = Math.max(T().now(), (lastStart[id] || 0) + .005); lastStart[id] = t; return t; }

  // round robin over t[poolKey], skipping voices with later events already scheduled (they can't take an earlier note)
  function pickVoice(t, poolKey, at){
    const pool = t[poolKey], idx = poolKey + 'Next';
    t[idx] = t[idx] || 0;
    for(let n = 0; n < pool.length; n++){ const v = pool[(t[idx] + n) % pool.length]; if((v.lastAt || 0) <= at){ t[idx] += n + 1; return {v, at}; } }
    const v = pool.reduce((a, b) => a.lastAt <= b.lastAt ? a : b);
    return {v, at: v.lastAt + .005};
  }

  // ------------------------------------------------------------ fast: pluck (move = unfiltered voices for placing and game end; time and midi optional)
  function pluckFM(digit, gr, gc, move, time, midi){
    const {t, p} = typeOf(digit);
    const {v: syn, at} = pickVoice(t, move ? 'movePlucks' : 'plucks', time == null ? T().now() : time);
    syn.lastAt = at + p.pluckHold;
    (move ? t.movePan : t.pan).pan.value = p.pan * SP.hover.pluckPan;
    syn.set(p.pluckSynth);
    vol(syn, levelName(p, 'Pluck'));
    syn.triggerAttackRelease(midi == null ? noteForGrid(gr, gc, p.octave) : T().Frequency(midi, 'midi'), p.pluckHold, at);
    busy(at + p.pluckHold + syn.envelope.release);
  }

  // ------------------------------------------------------------ slow: held notes with bend, fade and crossfade
  // d = mouse position along one axis relative to a cell (0..1 inside); equal-power crossfade across each edge
  function edgeWeight(d){
    const w = Math.max(0, Math.min(1, SP.hover.crossfadePercent / 100)), h = w / 2;
    if(w === 0) return d >= 0 && d < 1 ? 1 : 0;
    if(d <= -h || d >= 1 + h) return 0;
    if(d < h) return Math.sin((d + h) / w * Math.PI / 2);
    if(d > 1 - h) return Math.cos((d - (1 - h)) / w * Math.PI / 2);
    return 1;
  }
  // -1..1 outside the dead zone, 0 inside it
  function bendAmount(d){
    const pos = Math.max(0, Math.min(1, d)), lo = (1 - SP.hover.deadZone) / 2, hi = 1 - lo;
    if(pos < lo) return -(lo - pos) / Math.max(1e-6, lo);
    if(pos > hi) return (pos - hi) / Math.max(1e-6, 1 - hi);
    return 0;
  }
  // digits near the mouse, with their level, bend (bottom down, top up) and pan (left to right)
  function fieldCells(info){
    const out = [], H = SP.hover, c0 = Math.floor(info.gx), r0 = Math.floor(info.gy);
    for(let gr = r0 - 1; gr <= r0 + 1; gr++) for(let gc = c0 - 1; gc <= c0 + 1; gc++){
      const dx = info.gx - gc, dy = info.gy - gr, wx = edgeWeight(dx), wy = edgeWeight(dy);
      if(!wx || !wy) continue;
      const d = info.at(gr, gc);
      if(!d || !isVoiced(d.digit)) continue;
      const bend = -bendAmount(dy), pan = (Math.max(0, Math.min(1, dx)) * 2 - 1) * H.panWidth;
      out.push({key: gr + ',' + gc + ',' + d.digit, gr, gc, digit: d.digit, level: wx * wy * (1 - Math.abs(bend) * (1 - H.edgeLevel)), bend, pan});
    }
    return out;
  }
  function stopVoice(v){ v.syn.triggerRelease(); v.key = null; }
  function releaseAll(){ if(s) for(const t of allTypes()) for(const v of t.pool) if(v.key) stopVoice(v); }
  function updateField(info){
    const H = SP.hover, cells = fieldCells(info), keys = new Set(cells.map(c => c.key)), now = T().now();
    for(const t of allTypes()) for(const v of t.pool) if(v.key && !keys.has(v.key)) stopVoice(v);
    if(cells.length) s.reverb.wet.value = SP.heldReverb.wet;
    for(const c of cells){
      const {t, p} = typeOf(c.digit);
      let v = t.pool.find(x => x.key === c.key);
      if(!v){
        v = t.pool.find(x => !x.key);
        if(!v) continue;
        setHeld(v.syn, p, p.sustain);
        v.syn.detune.cancelScheduledValues(now);
        v.syn.detune.value = c.bend * p.bendRange * 100;
        v.pan.pan.cancelScheduledValues(now);
        v.pan.pan.value = c.pan;
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.value = 0;
        v.syn.triggerAttack(noteForGrid(c.gr, c.gc, p.octave));
        v.key = c.key;
      }
      vol(v.syn, levelName(p, 'Held'));
      v.gain.gain.rampTo(c.level, recovering ? H.idleRecover : H.fadeSmoothing);
      v.syn.detune.rampTo(c.bend * p.bendRange * 100, H.bendSmoothing);
      v.pan.pan.rampTo(c.pan, H.bendSmoothing);
    }
  }

  // ------------------------------------------------------------ choosing pluck or held note
  let sustainOn = false, curCell, timer = null, lastInfo = null;
  // idle fade: no movement for idleAfter s, then held notes fade out over idleFade s
  let idleTimer = null, idleEnd = null, idleFading = false, recovering = false;
  function clearIdle(){ clearTimeout(idleTimer); clearTimeout(idleEnd); idleTimer = idleEnd = null; }
  function armIdle(){
    clearIdle();
    if(idleFading){ idleFading = false; recovering = true; }   // moved during the fade: come back up
    idleTimer = setTimeout(() => {
      idleTimer = null;
      if(!ok()) return;
      const fade = SP.hover.idleFade;
      idleFading = true;
      try { for(const t of allTypes()) for(const v of t.pool) if(v.key) v.gain.gain.rampTo(0, fade); } catch(e){ console.warn('sound', e); }
      idleEnd = setTimeout(() => { idleEnd = null; idleFading = false; try { releaseAll(); } catch(e){} }, fade * 1000);
    }, SP.hover.idleAfter * 1000);
  }
  function resetHover(){
    releaseAll(); sustainOn = false; curCell = undefined; lastInfo = null;
    clearTimeout(timer); timer = null;
    clearIdle(); idleFading = false; recovering = false;
  }
  function hover(info){
    lastInfo = info;
    armIdle();
    if(!primed) return;   // first move onto the board: wait for a speed reading
    const key = info.cell || Math.floor(info.gy) + ',' + Math.floor(info.gx);
    if(key !== curCell){
      curCell = key;
      clearTimeout(timer); timer = null;
      if(speed > SP.hover.speedThreshold){
        if(sustainOn){ sustainOn = false; releaseAll(); }
        const gr = Math.floor(info.gy), gc = Math.floor(info.gx), d = info.at(gr, gc);
        if(d && isVoiced(d.digit)) pluckFM(d.digit, gr, gc);
        if(SP.hover.sustainAfter != null) timer = setTimeout(() => {
          timer = null;
          if(!ok() || curCell !== key || !lastInfo) return;
          sustainOn = true;
          try { updateField(lastInfo); } catch(e){ console.warn('sound', e); }
        }, SP.hover.sustainAfter);
      }
      else sustainOn = true;
    }
    if(sustainOn) updateField(info);
    recovering = false;
  }

  // clicking a cell stops the held note until the mouse moves to another cell
  document.addEventListener('pointerdown', e => {
    if(!s || !e.target.closest || !e.target.closest('#board .slot')) return;
    try { releaseAll(); } catch(err){}
    sustainOn = false; clearTimeout(timer); timer = null;
  }, true);

  // ------------------------------------------------------------ hooks: mouse
  // every mouse move over the grid
  const pointer = safe(info => { trackSpeed(info); trail.push({t: performance.now(), gx: info.gx, gy: info.gy}); hover(info); });

  // entering a different cell or arrow (an arrow and its cell tick once between them); digits are handled in pointer
  let lastEnterCell = null;
  const enter = safe(info => {
    const sameCell = info.cell !== null && info.cell === lastEnterCell;
    lastEnterCell = info.cell;
    if(sameCell) return;
    if(info.zone === 'arrow'){ if(throttle(25)) softTick('arrow', info); return; }
    if((info.zone === 'board' || (info.zone === 'ext' && SP.softWoodblock.includeEmptyExt)) && info.digit === null && throttle(25)) softTick('empty', info);
  });

  // mouse left the grid
  const leave = safe(() => { resetHover(); last = null; speed = 0; primed = false; lastEnterCell = null; trail = []; });

  // hovering a conversion option ('convert-option'), move-history entry n of total ('history'),
  // or a panel button / calculator control ('button')
  const hoverControl = safe((kind, n, total) => {
    if(kind === 'convert-option') softTick('convert');
    else if(kind === 'button') softTick('button');
    else if(kind === 'history') softTick('history', null, (total - 1 - n) * SP.softWoodblock.historyStep);
  });

  // ------------------------------------------------------------ shift strum
  // occupied cells of the shifted line (3x3 grid, r 0 = top row), ordered the way the shift moves
  function strumCells(grid, k, i, dir){
    const out = [], along = dir > 0 ? [0, 1, 2] : [2, 1, 0];
    for(const a of along){
      const r = k === 'row' ? i : a, c = k === 'row' ? a : i;
      if(grid[r][c]) out.push({r, c, digit: grid[r][c]});
    }
    return out;
  }
  // returns ms the slide waits (until the last tone comes in)
  function playShiftSequence(evt, now){
    const st = SP.shiftStrum, slide = window.PARAMS.motion.shift.duration / 1000 * st.length;
    const trNew = transposeNow(), trOld = transposeAt(shiftDirs.length - 1), rate = st.rateMs / 1000;
    const cells = strumCells(evt.before, evt.k, evt.i, evt.dir);
    const lead = Math.max(0, cells.length - 1) * rate, start = now + lead, end = start + slide;
    const arrive = start + Math.max(.001, slide * st.bendArrives);
    cells.forEach((cell, n) => {
      const {t, p} = typeOf(cell.digit), {v, at: t0} = pickVoice(t, 'strums', now + n * rate);
      v.lastAt = end;
      // the digit moves one cell along the line; off the board, the nearest board cell's pitch
      const to = evt.k === 'row' ? {r: cell.r, c: clamp3(cell.c + evt.dir)} : {r: clamp3(cell.r + evt.dir), c: cell.c};
      const fromMidi = midiFor(cell.r, cell.c, p.octave, trOld), toMidi = midiFor(to.r, to.c, p.octave, trNew);
      t.strumPan.pan.value = p.pan;
      setHeld(v, p, {...p.sustain, attack: st.attack}, SP.levels.strum);
      v.detune.cancelScheduledValues(t0);
      v.detune.setValueAtTime(0, t0);
      v.detune.setValueAtTime(0, start);
      v.detune.linearRampToValueAtTime((toMidi - fromMidi) * 100, arrive);
      v.triggerAttack(T().Frequency(fromMidi, 'midi'), t0);
      v.triggerRelease(end);
      busy(end + v.envelope.release);
    });
    if(evt.discarded){ vol(s.pop, 'discard'); s.pop.triggerAttackRelease('16n', start + .14); }
    busy(end);
    return lead * 1000;
  }

  // ------------------------------------------------------------ hooks: game actions
  // the number's cells (extension cells at the nearest board cell's pitch) play their held tones, dip and come back up
  function playConversion(evt, now){
    const st = SP.shiftStrum, slide = window.PARAMS.motion.shift.duration / 1000 * st.length, end = now + slide;
    const arrive = now + Math.max(.001, slide * st.bendArrives), seen = new Set();
    for(const cell of evt.cells){
      const {t, p} = typeOf(cell.digit), midi = midiFor(clamp3(cell.r), clamp3(cell.c), p.octave, transposeNow());
      if(seen.has(cell.digit + midi)) continue;
      seen.add(cell.digit + midi);
      const {v, at} = pickVoice(t, 'strums', now);
      v.lastAt = end;
      t.strumPan.pan.value = p.pan;
      setHeld(v, p, {...p.sustain, attack: st.attack}, SP.levels.strum);
      v.detune.cancelScheduledValues(at);
      v.detune.setValueAtTime(0, at);
      v.detune.linearRampToValueAtTime(-100 * st.convertBend, Math.max(arrive, at + .001));
      v.detune.linearRampToValueAtTime(0, Math.max(end, arrive + .001));
      v.triggerAttack(T().Frequency(midi, 'midi'), at);
      v.triggerRelease(end);
      busy(end + v.envelope.release);
    }
  }
  // evt.type: place {digit, r, c}, shift {k, i, dir, discarded, before} (returns ms the slide waits), convert/unconvert {cells}, blocked, select
  const action = safe(evt => {
    const now = T().now();
    if(['place', 'shift', 'convert', 'unconvert'].includes(evt.type)) releaseAll();   // the board changed under the mouse
    switch(evt.type){
      case 'place':     pluckFM(evt.digit, 5 + evt.r, 5 + evt.c, true); break;
      case 'shift':     return playShiftSequence(evt, now);
      case 'convert':
      case 'unconvert': playConversion(evt, now); break;
      case 'blocked':   vol(s.tick, 'blocked'); s.tick.triggerAttackRelease('C3', '32n'); break;
      case 'select':    playWoodblock(); break;
    }
  });

  // end of game: outcome 'win' (cells = the winning three {r, c, digit}) or 'tie' (placeholder tick)
  const result = safe(({outcome, cells}) => {
    if(outcome === 'tie'){ vol(s.tick, 'tie'); return s.tick.triggerAttackRelease('C3', '16n'); }
    cells.forEach(c => pluckFM(c.digit, 5 + c.r, 5 + c.c, true));
  });

  // you lost to the computer: its three cells arpeggiated from highest to lowest, then again an octave lower per num_octaves
  const lose = safe(({cells}) => {
    const now = T().now(), G = SP.gameEnd;
    const notes = cells.map(c => ({digit: c.digit, midi: midiFor(c.r, c.c, typeOf(c.digit).p.octave, transposeNow())})).sort((a, b) => b.midi - a.midi);
    let n = 0;
    for(let o = 0; o < G.num_octaves; o++) for(const x of notes) pluckFM(x.digit, 0, 0, true, now + n++ * G.arp_rate / 1000, x.midi - 12 * o);
  });

  // ------------------------------------------------------------ woodblocks
  function playWoodblock(){
    const p = SP.woodblock, w = s.woodblock;
    Object.assign(w, {pitchDecay: p.pitchDecay, octaves: p.octaves});
    w.envelope.decay = p.decay;
    vol(w, 'woodblock');
    s.wbFilter.frequency.value = p.filterFreq;
    s.wbFilter.Q.value = p.q;
    w.triggerAttackRelease(p.note, .02, nextTime('wb'));
  }
  // hover tick: pans by column and gets quieter toward the outer extension cells (info is absent for panel ticks)
  function softTick(kind, info, semis){
    const p = SP.softWoodblock, w = s.softWoodblock, g = extFade(info, p.extOuterLevel);
    if(g <= 0.0001) return;
    Object.assign(w, {pitchDecay: p.pitchDecay, octaves: p.octaves});
    Object.assign(w.envelope, {attack: p.attack, decay: p.decay});
    vol(w, 'softWoodblock', 20 * Math.log10(g));
    s.swbFilter.frequency.value = p.filterFreq;
    s.swbFilter.Q.value = p.q;
    s.swbPan.pan.value = info ? Math.max(-1, Math.min(1, (Number(info.cell.split(',')[1]) - 6) / 4)) * p.panWidth : 0;
    const shift = semis ?? (Math.random() * 2 - 1) * p.pitchJitter;
    w.triggerAttackRelease(T().Frequency(p.notes[kind]).transpose(shift), .02, nextTime('swb'));
  }
  // 1 on the board, fading to outerLevel at the outermost extension cell (measured at cell centres)
  function extFade(info, outerLevel){
    if(!info) return 1;
    const [gr, gc] = info.cell.split(',').map(Number);
    let d = 0;
    if(gr >= 5 && gr <= 7 && (gc < 5 || gc > 7)) d = gc < 5 ? 5 - gc : gc - 7;
    else if(gc >= 5 && gc <= 7 && (gr < 5 || gr > 7)) d = gr < 5 ? 5 - gr : gr - 7;
    if(d <= 0) return 1;
    return 1 - Math.min(1, (d - 0.5) / 3) * (1 - outerLevel);
  }
  // any button except board cells, arrows and conversion options gets the woodblock
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button');
    if(!b || b.disabled || b.classList.contains('slot') || b.classList.contains('arrow') || b.classList.contains('conv')) return;
    safe(playWoodblock)();
  }, true);

  // unlock audio on the first interaction
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);

  return {
    pointer, enter, leave, hoverControl, action, result, lose, board,
    // ms until the last scheduled move sound ends (0 when muted)
    busyMs: () => (ok() ? Math.max(0, (busyEnd - T().now()) * 1000) : 0),
    get on(){ return on; },
    set on(v){ if(!v && s) try { resetHover(); } catch(e){} on = v; if(v) unlock(); },
  };
})();
