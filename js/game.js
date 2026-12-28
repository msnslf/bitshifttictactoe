// Bit Shift Tac Toe: board UI, input, animation and game flow (rules in engine.js, sound in sound.js).
(() => {
  const P = window.PARAMS;
  const COLS='abc', PMIN=-4, PMAX=6;
  const cellName=(r,c)=>COLS[c]+(3-r);
  const lineName=(k,i)=> k==='row' ? `Row ${3-i}` : `Col ${COLS[i]}`;
  const fd = d => d===null || d===undefined ? '' : d===4 ? 'T' : String(d % 2);
  const fds = ds => ds.map(fd).join('');
  const svg = p => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`;
  const chev = {left:svg('M12.5 4.5 7 10l5.5 5.5'), right:svg('M7.5 4.5 13 10l-5.5 5.5'), up:svg('M4.5 12.5 10 7l5.5 5.5'), down:svg('M4.5 7.5 10 13l5.5-5.5')};
  const LINES = []; for(const k of ['row','col']) for(let i=0;i<3;i++) LINES.push([k,i]);
  const lid = (k,i) => k+':'+i;
  const clampP = p => Math.max(PMIN, Math.min(PMAX, p));
  const at = (k,i,p) => k==='row' ? {row:5+i, col:5+p} : {row:5+p, col:5+i};
  const put = (node,k,i,p) => { const g=at(k,i,p); node.style.gridRow=g.row; node.style.gridColumn=g.col; };

  // opts.p1 is the digit of whoever moves first: you (1) against the computer, Player 0 in two-player games
  let opts = {p1:1, mode:'ai'}, difficulty = P.ai.defaultDifficulty, depth = P.ai.difficulty[difficulty], thinking = false, aiGen = 0, worker = null;
  let S = Engine.newGame(opts), stack = [], sel = null, preview = null, msg = {text:'', err:false}, hoverLines = '';
  const winDigit = p => p===0 ? S.opts.p1 : 1-S.opts.p1;
  const nameOf = p => `Player ${winDigit(p)}`;
  const isAI = () => opts.mode==='ai';
  // the computer always plays 0s; player index 0 is whoever moves first
  const isComp = p => isAI() && winDigit(p)===0;
  const compTurn = () => isComp(S.turn);
  let whyMsg = '';

  const board = document.getElementById('board');
  const el = {cell:[[],[],[]], ext:{}, arrows:{}};
  function mk(tag, cls, html){ const n=document.createElement(tag); if(cls) n.className=cls; if(html!=null) n.innerHTML=html; return n; }
  const isMouse = e => e.pointerType === 'mouse';
  function bindMove(node, getMove){
    node.addEventListener('click', e => { e.stopPropagation(); if(node.classList.contains('blocked')){ whyMsg = node.dataset.why || ''; Sound.action({type:'blocked'}); render(); return; } commit(getMove()); });
    node.addEventListener('pointerenter', e => {
      if(!isMouse(e)) return;
      if(node.classList.contains('blocked')){ whyMsg = node.dataset.why || ''; render(); return; }
      if(!node.classList.contains('arrow')){ setPreview(getMove()); Sound.hoverControl('convert-option'); }
    });
    node.addEventListener('pointerleave', e => { if(!isMouse(e)) return; if(whyMsg){ whyMsg=''; render(); } if(preview){ preview=null; render(); } });
  }
  // Arrows sit just outside a line's digits (never on the board), placed from the committed state so they hold still during previews
  function layout(b,k,i){
    const ps=[...Engine.digitsAt(b,k,i).keys()];
    const first = ps.length ? Math.min(...ps) : 0, last = ps.length ? Math.max(...ps) : 2;
    return {lead:clampP(Math.min(first-1, -1)), trail:clampP(Math.max(last+1, 3))};
  }

  function build(){
    for(let r=0;r<3;r++) for(let c=0;c<3;c++){
      const b = mk('button','slot cell','<span class="dg"></span>');
      b.style.gridRow = 5+r; b.style.gridColumn = 5+c; b.dataset.lines = `row:${r} col:${c}`; b.dataset.r = r; b.dataset.c = c;
      b.addEventListener('click', () => {
        if(S.result) return;
        if(S.board.grid[r][c]===null){ sel=null; commit({t:'place', r, c, d:winDigit(S.turn)}); return; }
        sel = (sel && sel.r===r && sel.c===c) ? null : {r,c}; if(sel) Sound.action({type:'select'}); render();
      });
      board.appendChild(b); el.cell[r][c]=b;
    }
    for(const [k,i] of LINES){
      el.ext[lid(k,i)] = {};
      for(let p=PMIN;p<=PMAX;p++){
        if(p>=0 && p<=2) continue;
        const margin = p===PMIN || p===PMAX;
        const s = mk('div', 'slot ' + (margin ? 'margin' : 'ext'), '<span class="dg"></span>');
        put(s,k,i,p); s.dataset.lines = lid(k,i); s.dataset.k = k; s.dataset.i = i; s.dataset.p = p;
        s.addEventListener('click', () => {
          if(S.result || margin) return;
          const has = Engine.digitsAt(S.board,k,i).has(p);
          const same = sel && sel.k===k && sel.i===i && sel.p===(has ? p : undefined);
          sel = same ? null : (has ? {k,i,p} : {k,i}); render();
        });
        board.appendChild(s); el.ext[lid(k,i)][p]=s;
      }
    }
    el.convbox = mk('div','convbox'); el.convbox.hidden = true; board.appendChild(el.convbox);
    el.convtag = mk('div','convtag','3bal'); el.convtag.hidden = true; board.appendChild(el.convtag);
    // clicking anywhere outside the board's cells and the info panel closes the selection
    document.addEventListener('click', e => { if(sel && !e.target.closest('.slot, .info, .arrow')){ sel=null; render(); } });
    // the board is one filled square behind the cells; the hatch png covers the board and its overflow cells
    const fill = mk('div','boardfill'); fill.style.gridRow='5 / span 3'; fill.style.gridColumn='5 / span 3'; board.prepend(fill);
    const hatch = mk('div','hatch'); hatch.style.gridRow='2 / span 9'; hatch.style.gridColumn='2 / span 9'; board.appendChild(hatch);
    // full URLs: a url() inside a CSS variable would resolve from css/, not from the page
    if(P.board.hatch) for(const t of ['light','dark']) document.documentElement.style.setProperty(`--hatch-${t}`, `url("${new URL(P.board.hatch[t], document.baseURI).href}")`);
    document.documentElement.style.setProperty('--cell-max', P.board.cellMax + 'px');
    for(const [k,i] of LINES) for(const dir of [-1,1]){
      const name = k==='row' ? (dir<0?'left':'right') : (dir<0?'up':'down');
      const a = mk('button','arrow'+(name==='up'?' up':''),chev[name]); a.dataset.lines = lid(k,i); a.hidden = true;
      a.setAttribute('aria-label', `${lineName(k,i)}: shift ${name}`); a.dataset.title = `${lineName(k,i)}: shift ${name}`;
      bindMove(a, ()=>({t:'shift',k,i,dir}));
      board.appendChild(a); el.arrows[lid(k,i)+':'+dir] = {node:a, m:{t:'shift',k,i,dir}};
    }
    board.addEventListener('pointerover', e => {
      if(!isMouse(e)) return;
      const t = e.target.closest('[data-lines]'), v = t ? t.dataset.lines : '';
      if(v !== hoverLines){ hoverLines = v; render(); }
    });
    // mouse position and hovered cell, for sound.js
    let lastEnter = '';
    board.addEventListener('pointermove', e => {
      if(!isMouse(e)) return;
      const info = pointerInfo(e);
      Sound.pointer(info);
      const key = [info.zone, info.r, info.c, info.k, info.i, info.p].join(',');
      if(key !== lastEnter){ lastEnter = key; Sound.enter(info); }
    });
    board.addEventListener('pointerleave', () => { lastEnter = ''; Sound.leave(); if(hoverLines){ hoverLines=''; render(); } });

    const mq = window.matchMedia('(max-width: 820px)');
    const placePanels = () => {
      const narrow = mq.matches, top = document.getElementById('topstack'), bot = document.getElementById('botstack');
      for(const id of ['ptl','ptr']) (narrow ? top : board).appendChild(document.getElementById(id));
      for(const id of ['pbl','pbr']) (narrow ? bot : board).appendChild(document.getElementById(id));
    };
    placePanels(); mq.addEventListener ? mq.addEventListener('change', placePanels) : mq.addListener(placePanels);
    const logEl = document.getElementById('log');
    logEl.addEventListener('pointerover', e => {
      const li = e.target.closest('li[data-n]'); if(!li) return;
      const n = +li.dataset.n; if(n===histN && hist) return;
      histN = n; hist = stateAfter(n); Sound.hoverControl('history', n, S.log.length); render();
    });
    logEl.addEventListener('pointerleave', () => { if(hist && menuN < 0){ hist=null; histN=-1; render(); } });
    // click or right-click a move: Revert undoes that move and everything after it
    const menu = document.getElementById('logmenu');
    let menuN = -1;
    const closeMenu = () => { if(menuN < 0) return; menu.hidden = true; menuN = -1; if(hist && !logEl.matches(':hover')){ hist=null; histN=-1; } render(); };
    const openMenu = e => {
      const li = e.target.closest('li[data-n]'); if(!li) return;
      e.preventDefault();
      menuN = +li.dataset.n; histN = menuN; hist = stateAfter(menuN);
      menu.hidden = false;
      const w = menu.offsetWidth, h = menu.offsetHeight;
      menu.style.left = Math.min(e.clientX, innerWidth - w - 4) + 'px';
      menu.style.top = Math.min(e.clientY, innerHeight - h - 4) + 'px';
      render();
    };
    logEl.addEventListener('contextmenu', openMenu); logEl.addEventListener('click', openMenu);
    document.addEventListener('pointerdown', e => { if(menuN >= 0 && !menu.contains(e.target)) closeMenu(); }, true);
    window.addEventListener('blur', closeMenu); window.addEventListener('resize', closeMenu);
    document.addEventListener('scroll', closeMenu, true);
    document.getElementById('takeback').onclick = () => {
      const n = menuN; closeMenu();
      if(n < 0 || n >= stack.length) return; cancelAI();
      hist = null; histN = -1;
      S = stack[n]; stack = stack.slice(0, n);
      // against the computer, land on your own turn
      while(stack.length && isAI() && isComp(S.turn)) S = stack.pop();
      const k = S.log.length;
      sel=null; preview=null; whyMsg=''; msg={text: `Took back to before move ${k+1}.`, err:false}; render(); maybeAI();
    };
    const rb = document.getElementById('rulesbtn'), rp = document.getElementById('rulespanel');
    const closeRules = () => { rp.hidden = true; rb.focus(); };
    rb.onclick = () => { op.hidden = true; rp.hidden = false; rp.querySelector('.rulesbody').scrollTop = 0; document.getElementById('rulesclose').focus({preventScroll:true}); };
    document.getElementById('rulesclose').onclick = closeRules;
    document.addEventListener('keydown', e => {
      if(e.key!=='Escape') return;
      if(menuN >= 0) closeMenu();
      else if(!wp.hidden) start();
      else if(!op.hidden) closeOpts();
      else if(!rp.hidden) closeRules();
    });
    // Options: a full-screen window
    const op = document.getElementById('options'), ob = document.getElementById('optionsbtn');
    const openOpts = () => { rp.hidden = true; op.hidden = false; document.getElementById('optclose').focus(); };
    const closeOpts = () => { op.hidden = true; ob.focus(); };
    ob.onclick = openOpts;
    document.getElementById('optclose').onclick = closeOpts;
    op.addEventListener('click', e => { if(e.target === op) closeOpts(); });
    rp.addEventListener('click', e => { if(e.target === rp) closeRules(); });
    // Welcome screen, on every page load: borrows the rules text and option rows, and returns them on Start
    const wp = document.getElementById('welcome'), wh = document.getElementById('welcomehead'), wb = document.getElementById('welcomebody');
    const page = document.querySelector('.wrap'), rules = rp.querySelector('.rulesbody'), optRows = [...op.querySelectorAll('.optrow')];
    const start = () => {
      document.getElementById('rulesclose').before(rules);
      document.getElementById('optclose').before(...optRows);
      wp.hidden = true; page.inert = false; rb.focus({preventScroll:true});
    };
    wb.append(rules); document.getElementById('welcomeopts').append(...optRows);
    wh.onclick = () => {
      const open = wb.hidden;
      wb.hidden = !open; wh.setAttribute('aria-expanded', String(open)); wh.querySelector('.chev').textContent = open ? '▲' : '▼';
    };
    document.getElementById('startbtn').onclick = start;
    wp.hidden = false; page.inert = true;
    const restart = () => { cancelAI(); opts.p1 = isAI() ? 1 : 0; stack=[]; S=Engine.newGame(opts); sel=null; preview=null; whyMsg=''; msg={text:'', err:false}; render(); maybeAI(); };
    document.getElementById('newgame').onclick = restart;
    document.querySelectorAll('#diffseg button').forEach(b => b.onclick = () => { if(!isAI()) return; difficulty = b.dataset.d; depth = P.ai.difficulty[difficulty]; render(); });
    document.querySelectorAll('#soundseg button').forEach(b => b.onclick = () => { Sound.on = b.dataset.s === '1'; render(); });
    const ms = document.getElementById('modeseg');
    ms.querySelectorAll('button').forEach(b => b.onclick = () => { if(opts.mode===b.dataset.m) return; opts.mode = b.dataset.m; restart(); msg={text: isAI() ? 'New game against the computer.' : 'New two-player game.', err:false}; render(); });
    document.addEventListener('keydown', e => {
      if(!sel || sel.r===undefined || S.result || e.metaKey || e.ctrlKey) return;
      if(e.key==='Escape'){ sel=null; render(); }
    });
  }

  function pointerInfo(e){
    const rect = board.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
    const info = {x, y, zone:'gap', r:null, c:null, k:null, i:null, p:null, digit:null};
    const arrow = e.target.closest('.arrow'), slot = e.target.closest('.slot');
    let v;
    if(arrow) info.zone = 'arrow';
    else if(slot && slot.dataset.r !== undefined){ info.zone = 'board'; info.r = +slot.dataset.r; info.c = +slot.dataset.c; v = S.board.grid[info.r][info.c]; }
    else if(slot && slot.dataset.k !== undefined && slot.classList.contains('ext')){
      info.zone = 'ext'; info.k = slot.dataset.k; info.i = +slot.dataset.i; info.p = +slot.dataset.p;
      v = Engine.digitsAt(S.board, info.k, info.i).get(info.p);
    }
    if(v !== null && v !== undefined) info.digit = fd(v);
    // position in grid cells (board cells are rows/cols 5-7), valid anywhere over the grid, plus a lookup for neighbours
    const c0 = el.cell[0][0].getBoundingClientRect();
    info.gx = 5 + (e.clientX - c0.left) / c0.width; info.gy = 5 + (e.clientY - c0.top) / c0.height; info.at = digitAtGrid;
    const tgt = arrow || slot; info.cell = tgt ? tgt.style.gridRow + ',' + tgt.style.gridColumn : null;   // an arrow shares its cell's
    return info;
  }
  // what's in grid row gr, column gc (as placed by at()), for sound.js: {digit} or null
  function digitAtGrid(gr, gc){
    const r = gr - 5, c = gc - 5, inR = r >= 0 && r < 3, inC = c >= 0 && c < 3;
    let v;
    if(inR && inC) v = S.board.grid[r][c];
    else if(inR && c > PMIN && c < PMAX) v = Engine.digitsAt(S.board, 'row', r).get(c);
    else if(inC && r > PMIN && r < PMAX) v = Engine.digitsAt(S.board, 'col', c).get(r);
    else return null;
    return v === null || v === undefined ? null : {digit: fd(v)};
  }

  function setPreview(m){ const chk = Engine.check(S, m); preview = chk.res ? {m, res:chk.res, ok:chk.ok} : null; render(); }

  const dirWord = (k,dir) => k==='row' ? (dir<0?'←':'→') : (dir<0?'↑':'↓');
  function describe(m){
    if(m.t==='place') return `${fd(m.d)} → ${cellName(m.r,m.c)}`;
    if(m.t==='unconv'){ const N = Engine.numberAt(S.board,m.k,m.i,m.p); return `${lineName(m.k,m.i)} ${N ? fds(N.digits) : ''} back to binary`; }
    if(m.t==='conv'){ const N = Engine.numberAt(S.board,m.k,m.i,m.p); return `${lineName(m.k,m.i)} ${N ? fds(N.digits) : ''} to ternary`; }
    return `${lineName(m.k,m.i)} shift ${dirWord(m.k,m.dir)}`;
  }
  function effects(m, info){
    const lost = info.cut ? `${info.cut} digit${info.cut>1?'s':''} past the last extension cell discarded` : '';
    if(m.t==='unconv') return [`${fds(info.src)} in balanced ternary = ${info.value} = ${info.dst.join('')}₂`, lost].filter(Boolean).join('; ');
    if(m.t==='conv') return [info.src ? `${fds(info.src)}₂ = ${info.value} = ${fds(info.dst)} in balanced ternary` : '', lost].filter(Boolean).join('; ');
    if(m.t!=='shift') return '';
    const parts=[], where = m.dir<0 ? (m.k==='row'?'left':'top') : (m.k==='row'?'right':'bottom');
    if(info.left!==null) parts.push(`${fd(info.left)} moved off the ${where}`);
    if(info.entered!==null && info.entered!==undefined) parts.push(`${fd(info.entered)} slid onto the board`);
    if(lost) parts.push(lost);
    return parts.join('; ');
  }

  function cancelAI(){ aiGen++; thinking = false; }
  function getWorker(){
    if(worker!==null) return worker;
    try {
      if(location.protocol === 'file:') throw new Error('workers need http');
      worker = new Worker('js/ai-worker.js');
      worker.onmessage = e => onAIMove(e.data.gen, e.data.m);
      // if the worker fails, finish this turn on the main thread and stop using it
      worker.onerror = () => { worker = false; if(thinking){ const g = aiGen; setTimeout(() => onAIMove(g, AI.choose(S, depth)), 30); } };
    } catch(err) { worker = false; }
    return worker;
  }
  function onAIMove(gen, m){ if(gen!==aiGen || !thinking) return; thinking = false; if(m) commit(m, true); else render(); }
  function maybeAI(){
    if(S.result || !compTurn() || thinking) return;
    thinking = true; const gen = ++aiGen; render();
    const w = getWorker();
    if(w) w.postMessage({st:S, depth, gen});
    else setTimeout(() => onAIMove(gen, AI.choose(S, depth)), 60);
  }

  let convTimer = 0;
  function showConverted(m, info){
    const {k,i,p} = m, len = info.dst ? info.dst.length : 1;
    const a = Math.max(PMIN+1, p-len+1), z = Math.min(PMAX-1, p);
    if(z < a) return;
    const span = `${5+a} / ${5+z+1}`, g = at(k,i,p);
    if(k==='row'){ el.convbox.style.gridRow = 5+i; el.convbox.style.gridColumn = span; } else { el.convbox.style.gridColumn = 5+i; el.convbox.style.gridRow = span; }
    el.convtag.className = 'convtag ' + k; el.convtag.textContent = m.t==='unconv' ? '2' : '3bal';
    if(p>=PMIN+1 && p<=PMAX-1){ el.convtag.style.gridRow = g.row; el.convtag.style.gridColumn = g.col; el.convtag.hidden = false; } else el.convtag.hidden = true;
    el.convbox.hidden = false;
    const cm = P.motion.convertMark;
    for(const n of [el.convbox, el.convtag]){
      n.getAnimations().forEach(a => a.cancel());
      n.animate([{opacity:1}, {opacity:1, offset:cm.hold}, {opacity:0}], {duration:cm.duration, fill:'forwards'});
    }
    clearTimeout(convTimer); convTimer = setTimeout(() => { el.convbox.hidden = true; el.convtag.hidden = true; }, cm.duration + 100);
  }
  function commit(m, fromAI){
    if(!fromAI && (compTurn() || thinking)) return;
    const before = S, label = describe(m);
    const out = Engine.playRaw(S, m);
    if(out.error){ msg={text:out.error, err:true}; render(); return; }
    hist = null; histN = -1;
    stack.push(before); S = out.st; sel=null; preview=null; whyMsg=''; el.convbox.hidden = true; el.convtag.hidden = true;
    S.log[S.log.length-1].label = label;
    const fx = effects(m, out.info);
    msg = {text: `${nameOf(before.turn)}: ${label}${fx ? '. ' + fx[0].toUpperCase()+fx.slice(1) : ''}.`, err:false};
    if(m.t==='conv' || m.t==='unconv') showConverted(m, out.info);
    render();
    // sound goes first: before a shift it strums the line, and the slide waits for that (lead, in ms)
    const lead = playMoveSound(m, out.info, before) || 0;
    animateMove(m, out.info, lead);
    if(!fromAI) afterMoveSettles(maybeAI);
  }
  // the computer waits for this move's digit animations and sounds, then PARAMS.ai.replyDelay
  function afterMoveSettles(fn){
    const anims = (board.getAnimations ? board.getAnimations({subtree:true}) : [])
      .filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.slot'));
    Promise.all(anims.map(a => a.finished.catch(() => {}))).then(() => {
      setTimeout(fn, Sound.busyMs() + P.ai.replyDelay);
    });
  }

  // ---- digits: drawn as text, or as sprite-sheet frames when PARAMS.sprites.enabled
  const SP = P.sprites;
  // CSS masks can't load files from file://, so the digits fall back to text there
  if(SP.enabled && SP.tint && location.protocol === 'file:'){
    SP.enabled = false;
    console.warn('Bit Shift Tac Toe: opened from a file, so the digit sprites are off. Serve the folder (python3 -m http.server 8000) to see them.');
  }
  const spriteRows = Math.max(...Object.values(SP.rows), ...Object.values(SP.morphRows || {})) + 1;
  const restFrame = SP.restFrame < 0 ? SP.frames + SP.restFrame : SP.restFrame;
  const framePct = f => SP.frames > 1 ? (f / (SP.frames - 1)) * 100 : 0;
  const rowPct = r => spriteRows > 1 ? (r / (spriteRows - 1)) * 100 : 0;
  // a sheet position as style properties: the mask when tinting, otherwise the background
  const spritePos = (f, row) => { const p = `${framePct(f)}% ${rowPct(row)}%`; return SP.tint ? {maskPosition:p, webkitMaskPosition:p} : {backgroundPosition:p}; };
  function setDigit(node, v, inExt){
    delete node.dataset.ghost;
    node.dataset.v = v===null || v===undefined ? '' : fd(v);
    if(!SP.enabled){ node.textContent = fd(v); return; }
    node.textContent = '';
    if(v===null || v===undefined){ node.className = 'dg'; node.removeAttribute('style'); return; }
    const row = SP.rows[fd(v)];
    const img = `url("${SP.src}")`, size = `${SP.frames * 100}% ${spriteRows * 100}%`;
    node.className = 'dg sprite' + (SP.tint ? ' tint' : '');
    node.dataset.row = row;
    node.removeAttribute('style');
    Object.assign(node.style, SP.tint
      ? {maskImage: img, webkitMaskImage: img, maskSize: size, webkitMaskSize: size}
      : {backgroundImage: img, backgroundSize: size},
      spritePos(restFrame, row), {
      aspectRatio: `${SP.frameWidth} / ${SP.frameHeight}`,
      // whole multiples of 8px, like the text digits, so the font's pixels stay sharp
      width: `round(down, calc(var(--cs) * ${inExt ? (SP.extSize ?? SP.size) : SP.size}), 8px)`,
      opacity: inExt && SP.extOpacity !== 1 ? SP.extOpacity : '',
    });
  }

  // ---- animation layer: plays a finished move over the already-updated board
  const reduceMotion = P.motion.respectReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function digitNode(k,i,p){
    if(p>=0 && p<=2) return (k==='row' ? el.cell[i][p] : el.cell[p][i]).firstChild;
    const s = el.ext[lid(k,i)][p];
    return s && p>PMIN && p<PMAX ? s.firstChild : null;
  }
  // plays frames a..b of a sheet row (b < a plays it backwards), one frame every 1/fps
  function playRow(node, row, a, b, delay=0, fill='backwards'){
    const n = Math.abs(b - a) + 1;
    return node.animate([spritePos(a, row), spritePos(b, row)],
      {duration: n / SP.fps * 1000, delay, easing:`steps(${n}, jump-none)`, fill});
  }
  // a digit appearing: plays its sprite-sheet row when sprites are on, otherwise the wipe/scale from PARAMS
  function drawIn(node, delay=0, cfg=P.motion.place){
    if(reduceMotion || !node || !node.dataset.v) return;
    if(SP.enabled){ playRow(node, +node.dataset.row, 0, restFrame, delay); return; }
    const from = {opacity:cfg.fromOpacity ?? .35, transform:`scale(${cfg.fromScale ?? .9})`}, to = {opacity:1, transform:'none'};
    if(cfg.wipe !== false){ from.clipPath = 'inset(0 100% 0 0)'; to.clipPath = 'inset(0 0 0 0)'; }
    node.animate([from, to], {duration:cfg.duration, delay, easing:cfg.easing, fill:'backwards'});
  }
  // a converted cell changing glyph: plays the morph row, backwards for the opposite direction
  function morph(node, from, to, delay=0){
    if(reduceMotion || !node || !node.dataset.v) return;
    const fwd = SP.morphRows[`${from}>${to}`], back = SP.morphRows[`${to}>${from}`];
    if(fwd !== undefined) playRow(node, fwd, 0, SP.frames - 1, delay);
    else if(back !== undefined) playRow(node, back, SP.frames - 1, 0, delay);
  }
  // a digit a conversion removed: shown briefly, playing its place row backwards, then cleared
  function drawOut(node, v, inExt, delay=0){
    if(reduceMotion || !node || node.dataset.v) return;
    setDigit(node, v, inExt);
    node.dataset.ghost = '1';
    const a = playRow(node, +node.dataset.row, restFrame, 0, delay, 'both');
    a.finished.catch(() => {}).then(() => { if(node.dataset.ghost === '1') setDigit(node, null); a.cancel(); });
  }
  function slide(node, dx, dy, delay=0){
    if(reduceMotion || !node || !node.dataset.v) return;
    const c = P.motion.shift, o = 1 + (c.overshoot || 0);
    // fill:'backwards' holds the digit at its old spot during the delay
    node.animate([{transform:`translate(${dx*o}px, ${dy*o}px)`}, {transform:'none'}], {duration:c.duration, easing:c.easing, delay, fill:'backwards'});
  }
  function animateMove(m, info, lead=0){
    if(m.t==='place') drawIn(digitNode('row', m.r, m.c));
    else if(m.t==='shift'){
      const step = el.cell[0][1].getBoundingClientRect().left - el.cell[0][0].getBoundingClientRect().left;
      // each digit now at p came from p - dir, one cell back along the line
      for(let p=PMIN+1; p<PMAX; p++){ const off = -m.dir*step; slide(digitNode(m.k,m.i,p), m.k==='row'?off:0, m.k==='col'?off:0, lead); }
    }
    else if((m.t==='conv' || m.t==='unconv') && info.dst){
      const n = info.dst.length, c = P.motion.convert;
      if(SP.enabled && !SP.convertUsesSheet) return;
      if(!SP.enabled){ for(let t=0; t<n; t++) drawIn(digitNode(m.k, m.i, m.p-(n-1-t)), t*c.stagger, c); return; }
      // sprites: each cell morphs from its old glyph to its new one (both lists end at m.p)
      const src = info.src || [], len = Math.max(n, src.length);
      for(let t=0; t<len; t++){
        const p = m.p - (len-1-t), node = digitNode(m.k, m.i, p), delay = t*c.stagger;
        const was = src[src.length-len+t], now = info.dst[n-len+t];
        if(now === undefined){ if(was !== undefined) drawOut(node, was, p<0 || p>2, delay); }
        else if(was === undefined) drawIn(node, delay);
        else if(fd(was) !== fd(now)) morph(node, fd(was), fd(now), delay);
      }
    }
  }
  // shifts this game for sound.js, in order: +1 right or up, -1 left or down (dir -1 = left/up)
  const shiftTranspose = st => st.log.filter(e => e.m && e.m.t === 'shift').map(e => (e.m.k === 'row') === (e.m.dir > 0) ? 1 : -1);
  // a win by a person: either player in two-player games, you against the computer
  const humanWon = () => !!S.result && S.result.type==='win' && !(isAI() && isComp(S.result.player));
  // the winning three cells as {r, c, digit}, for sound.js
  const winCellsOf = R => R.lines.find(l => l.d===winDigit(R.player)).cells.map(([r,c]) => ({r, c, digit:fd(S.board.grid[r][c])}));
  // a converted number's original digits as {r, c, digit}, ending at m.p (r/c can fall outside the board in extension cells)
  const numberCells = (m, src) => src.map((d, n) => { const pos = m.p - src.length + 1 + n; return m.k==='row' ? {r:m.i, c:pos, digit:fd(d)} : {r:pos, c:m.i, digit:fd(d)}; });
  // the 3x3 board as digits ('0' | '1' | 'T' | null), r 0 = top row, for sound.js
  const boardDigits = b => b.grid.map(row => row.map(v => v === null ? null : fd(v)));
  // tells sound.js what just happened (render() has already passed it the new board); returns ms the slide waits
  function playMoveSound(m, info, before){
    let lead = 0;
    if(m.t==='place') Sound.action({type:'place', digit:fd(m.d), r:m.r, c:m.c});
    else if(m.t==='shift') lead = Sound.action({type:'shift', k:m.k, i:m.i, dir:m.dir, discarded:info.cut||0, before:boardDigits(before.board)}) || 0;
    else if(m.t==='conv' || m.t==='unconv') Sound.action({type: m.t==='unconv' ? 'unconvert' : 'convert', cells:numberCells(m, info.src || [])});
    if(S.result) setTimeout(() => {
      const R = S.result;
      if(R.type==='tie' || R.type==='stuck') return Sound.result({outcome:'tie'});
      if(humanWon()) Sound.result({outcome:'win', cells:winCellsOf(R)});
      else Sound.lose({cells:winCellsOf(R)});
    }, 320 + lead);
    return lead;
  }

  function activeLines(){
    const s = new Set(hoverLines ? hoverLines.split(' ') : []);
    if(sel){ if(sel.r!==undefined){ s.add('row:'+sel.r); s.add('col:'+sel.c); } else s.add(lid(sel.k,sel.i)); }
    return s;
  }

  // move history hover: show the board as it stood right after that move
  let hist = null, histN = -1, logKey = '';
  const stateAfter = n => n+1 < stack.length ? stack[n+1] : S;
  function render(){
    Sound.board({full: Engine.isFull(S.board), won: humanWon(), transpose: shiftTranspose(S)});   // delay opens on a full board or a win; shifts transpose pitches
    // hovering a conversion option leaves the digits in place and colours the number it would convert
    const view = hist ? hist.board : S.board;
    const pm = !hist && preview && (preview.m.t==='conv' || preview.m.t==='unconv') ? preview.m : null;
    const pN = pm ? Engine.numberAt(S.board, pm.k, pm.i, pm.p) : null;
    const inNum = (k, i, pos) => !!pN && k===pm.k && i===pm.i && pos>=pN.start && pos<pN.start+pN.digits.length;
    const cellInNum = (r, c) => inNum('row', r, c) || inNum('col', c, r);
    const winCells = new Set(((hist ? hist.result : S.result)?.lines||[]).flatMap(l=>l.cells.map(([r,c])=>r+','+c)));
    const live = !S.result, act = activeLines();

    for(let r=0;r<3;r++) for(let c=0;c<3;c++){
      const b = el.cell[r][c], v = view.grid[r][c];
      b.className = 'slot cell' + (v!==null && cellInNum(r,c) ? ' tn':'') + (sel && sel.r===r && sel.c===c ? ' sel':'') + (winCells.has(r+','+c)?' win':'');
      setDigit(b.firstChild, v, false);
      b.setAttribute('aria-label', `${cellName(r,c)}: ${v===null?'empty':fd(v)}`);
    }
    for(const [k,i] of LINES){
      const id = lid(k,i), dm = Engine.digitsAt(view,k,i);
      for(const p in el.ext[id]){
        const pos = +p, s = el.ext[id][p];
        if(pos===PMIN || pos===PMAX) continue;
        const d = dm.get(pos);
        s.className = 'slot ext' + (d!==undefined && inNum(k,i,pos) ? ' tn':'') + (sel && sel.k===k && sel.i===i && sel.p===pos ? ' sel':'');
        setDigit(s.firstChild, d, true);
      }
      const L = layout(S.board,k,i);
      for(const dir of [-1,1]){
        const {node,m} = el.arrows[id+':'+dir];
        put(node,k,i, dir<0 ? L.lead : L.trail);
        node.hidden = !(live && act.has(id)) || !!hist;
        if(!node.hidden){
          const chk = Engine.check(S, m);
          node.classList.toggle('blocked', !chk.ok);
          node.title = chk.ok ? node.dataset.title : '';
          node.dataset.why = chk.ok ? '' : `Can't shift ${lineName(m.k,m.i).toLowerCase()} ${dirWord(m.k,m.dir)}: ${chk.reason.toLowerCase()}.`;
          node.setAttribute('aria-label', chk.ok ? node.dataset.title : `${node.dataset.title}, blocked: ${chk.reason}`);
        }
      }
    }
    renderTray(); renderSide();
    syncCalc();
  }

  // Info panel calculator: binary <-> balanced ternary (T = -1). Focusing either box clears both.
  // It closes when the Info panel starts showing something and stays closed until you open it again.
  let calcOpen = true, calcBusy = false;
  function syncCalc(){
    const calc = document.getElementById('calc');
    const busy = !!document.getElementById('tray').textContent.trim() || !!document.getElementById('status').textContent.trim();
    if(busy && !calcBusy){
      const typing = calc.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';   // don't snap shut while you're typing
      if(!typing) calcOpen = false;
    }
    calcBusy = busy;
    calc.classList.toggle('closed', !calcOpen);
    const head = document.getElementById('calchead');
    head.setAttribute('aria-expanded', String(calcOpen));
    head.querySelector('.chev').textContent = calcOpen ? '▼' : '▲';
  }
  function buildCalc(){
    document.getElementById('calchead').onclick = () => { calcOpen = !calcOpen; syncCalc(); };
    const bin = document.getElementById('calcbin'), tern = document.getElementById('calctern');
    const toTern = n => {   // BigInt -> balanced ternary string
      if(n === 0n) return '0';
      let s = '';
      while(n !== 0n){ let r = ((n % 3n) + 3n) % 3n; if(r === 2n){ s = 'T' + s; n = (n + 1n) / 3n; } else { s = String(r) + s; n = (n - r) / 3n; } }
      return s;
    };
    const fromTern = s => [...s].reduce((v, ch) => v * 3n + (ch === 'T' ? -1n : BigInt(ch)), 0n);
    const toBin = n => n < 0n ? '−' + (-n).toString(2) : n.toString(2);
    const clear = () => { bin.value = ''; tern.value = ''; };
    bin.addEventListener('focus', clear); tern.addEventListener('focus', clear);
    document.getElementById('calc').addEventListener('focusout', () => setTimeout(syncCalc));
    bin.addEventListener('input', () => {
      bin.value = bin.value.replace(/[^01]/g, '');
      tern.value = bin.value ? toTern(BigInt('0b' + bin.value)) : '';
    });
    tern.addEventListener('input', () => {
      tern.value = tern.value.toUpperCase().replace(/[^01T]/g, '');
      bin.value = tern.value ? toBin(fromTern(tern.value)) : '';
    });
  }

  let trayKey = '';
  function renderTray(){
    const tray = document.getElementById('tray');
    // rebuild only when the selection or position changes, so hovered buttons stay put during previews
    const key = JSON.stringify([sel, S.log.length, !!S.result, stack.length, thinking]);
    if(key===trayKey) return; trayKey = key;
    if(S.result){ tray.innerHTML = `<p>Game over. Start a new game or revert a move.</p>`; return; }
    if(compTurn()){ tray.innerHTML = `<p class="thinking">Player 0 is thinking…</p>`; return; }
    // nothing (or an empty cell) selected: the box stays empty
    if(!sel || (sel.r===undefined && sel.p===undefined)){ tray.innerHTML = ''; return; }
    if(sel.r!==undefined && S.board.grid[sel.r][sel.c]===null){ tray.innerHTML = ''; return; }
    // a digit is selected: offer the numbers that end on it
    const cands = sel.r!==undefined ? [['row',sel.r,sel.c],['col',sel.c,sel.r]] : [[sel.k,sel.i,sel.p]];
    const where = sel.r!==undefined ? cellName(sel.r,sel.c) : `${lineName(sel.k,sel.i)} extension`;
    const opts2 = cands.map(([k,i,p]) => ({k,i,p,N:Engine.numberAt(S.board,k,i,p)})).filter(o=>o.N && o.N.digits.length>1);
    if(!opts2.length){
      tray.innerHTML = `<div class="t">${where}</div><p>No number of two or more digits ends here. A row number ends at its rightmost digit and a column number at its bottom digit, just before an empty cell. Single digits can't be converted.</p>`;
      return;
    }
    tray.innerHTML = `<div class="t">Convert a number ending at ${where}</div><div class="convs"></div>`;
    const wrap = tray.querySelector('.convs');
    const full = Engine.isFull(S.board);
    for(const {k,i,p,N} of opts2){
      // a number with a T in it is balanced ternary; on a full board it can convert back to binary
      if(N.digits.includes(4)){
        const m = {t:'unconv',k,i,p}, chk = Engine.check(S, m), btn = mk('button','conv');
        if(chk.ok){ const {v,bits} = Engine.fromBalanced(N);
          btn.innerHTML = `<span class="ln">${lineName(k,i)}</span><span class="nums"><span class="to">${fds(N.digits)}</span><sub>3bal</sub> = ${v}<sub>10</sub> → ${bits.join('')}<sub>2</sub></span>`; }
        else { btn.disabled = true; btn.innerHTML = `<span class="ln">${lineName(k,i)}</span><span class="nums">${fds(N.digits)}</span><span class="why">${full ? chk.reason : 'Has a T, so it can only convert back to binary, and only when the board is full'}.</span>`; }
        bindMove(btn, () => m); wrap.appendChild(btn);
        continue;
      }
      const m = {t:'conv',k,i,p}, chk = Engine.check(S, m);
      const btn = mk('button','conv');
      if(chk.ok){
        const {v,bt} = Engine.toBalanced(N);
        btn.innerHTML = `<span class="ln">${lineName(k,i)}</span><span class="nums">${fds(N.digits)}<sub>2</sub> = ${v}<sub>10</sub> → <span class="to">${bt.map(d=>d<0?'T':d).join('')}</span><sub>3bal</sub></span>`;
      } else {
        btn.disabled = true;
        btn.innerHTML = `<span class="ln">${lineName(k,i)}</span><span class="nums">${fds(N.digits)}</span><span class="why">${chk.reason}.</span>`;
      }
      bindMove(btn, () => m); wrap.appendChild(btn);
    }
  }

  function renderSide(){
    for(const p of [0,1]){
      const n = document.getElementById('pl'+p), w = winDigit(p);
      n.className = `pl w${w}` + (!S.result && S.turn===p ? ' on' : '');
      n.querySelector('.nm').textContent = nameOf(p);
      n.querySelector('.who2').textContent = isAI() ? (isComp(p) ? 'computer' : 'you') : (p===0 ? 'first' : 'second');
    }
    document.querySelectorAll('#modeseg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m===opts.mode)));
    const off2p = !isAI();
    document.getElementById('diffrow').classList.toggle('off', off2p);
    document.querySelectorAll('#diffseg button').forEach(b => { b.disabled = off2p; b.setAttribute('aria-pressed', String(b.dataset.d===difficulty)); });
    document.querySelectorAll('#soundseg button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.s==='1')===!!Sound.on)));
    const st = document.getElementById('status');
    if(hist){
      st.className = 'status'; st.textContent = `Showing the board after move ${histN+1}: ${S.log[histN]?.label || ''}. Move off the list to return.`;
    } else if(S.result){
      const R = S.result; let t;
      if(R.type==='win'){ const l=R.lines.find(x=>x.d===winDigit(R.player)); t = `${nameOf(R.player)} wins with ${l.k==='diag'?(l.i?'the anti-diagonal':'the diagonal'):lineName(l.k,l.i).toLowerCase()}.`; }
      else if(R.type==='tie') t = 'Tie. One move made both a 0-line and a 1-line.';
      else t = 'Draw. No legal moves remain.';
      st.className = 'status'; st.innerHTML = `<div class="result">${t}</div>`;
    } else if(whyMsg){
      st.className = 'status err'; st.textContent = whyMsg;
    } else if(preview){
      st.className = 'status' + (preview.ok ? '' : ' err');
      const fx = effects(preview.m, preview.res.info);
      st.textContent = preview.ok ? `Preview: ${describe(preview.m)}${fx ? '. ' + fx : ''}.` : `Not allowed: ${Engine.check(S, preview.m).reason}.`;
    } else {
      st.className = 'status' + (msg.err ? ' err' : '');
      // moves are listed in the history, so only errors show here
      st.textContent = msg.err ? msg.text : '';
    }
    const log = document.getElementById('log');
    // rebuild only when the moves change, so hovering an entry doesn't scroll the list
    const lk = S.log.map(e=>e.label).join('|');
    if(lk !== logKey){
      logKey = lk;
      log.innerHTML = S.log.length ? '' : '<li class="empty">No moves yet.</li>';
      S.log.forEach((e, n) => {
        const li = mk('li', '', `<span class="n">${n+1}</span><span class="who w${winDigit(e.player)}">P${winDigit(e.player)}</span><span></span>`);
        li.lastChild.textContent = e.label || ''; li.dataset.n = n; li.title = 'Click to revert';
        log.appendChild(li);
      });
      log.scrollTop = log.scrollHeight;
    }
    log.querySelectorAll('li').forEach(li => li.classList.toggle('hv', hist!==null && +li.dataset.n===histN));
  }

  // soft woodblock when the mouse moves onto a panel button, a button in the Options / How to play windows, or a calculator control
  const HOVER_TICK = '#newgame, #rulesbtn, #optionsbtn, #calchead, #calcbin, #calctern, .options button';
  let lastTick = null;
  document.addEventListener('pointerover', e => {
    const t = e.target.closest && e.target.closest(HOVER_TICK);
    if(t === lastTick) return;
    lastTick = t;
    if(t && !t.disabled) Sound.hoverControl('button');
  });

  build(); buildCalc(); render(); maybeAI();
})();
