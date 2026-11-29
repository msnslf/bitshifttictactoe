// Bit Shift Tac Toe: game rules as pure functions over plain state (used by the page, the AI worker and tools/simulate.js).

const Engine = (() => {
  const empty3 = () => [[null,null,null],[null,null,null],[null,null,null]];
  const tapes = () => ({row:[[],[],[]], col:[[],[],[]]});
  const cloneT = t => ({row:t.row.map(x=>x.slice()), col:t.col.map(x=>x.slice())});
  const cloneB = b => ({grid:b.grid.map(r=>r.slice()), hi:cloneT(b.hi), lo:cloneT(b.lo)});
  const key = b => JSON.stringify([b.grid,b.hi,b.lo]);
  // grid[r][c]: r=0 is the top row (row 3). A row's positions 0..2 are columns a..c; a column's are rows 3..1.
  const cellsOf = (k,i) => [0,1,2].map(j => k==='row' ? [i,j] : [j,i]);
  const trim = t => { while(t.length && t[t.length-1]===null) t.pop(); return t; };
  const fill = t => { for(let x=0;x<t.length;x++) if(t[x]===undefined) t[x]=null; return t; };

  // hi: off-board on the leading side (left / above), nearest first. lo: trailing side (right / below), nearest first. Gaps are null.
  function readLine(b,k,i){
    const hi=b.hi[k][i];
    return {arr:[...hi.slice().reverse(), ...cellsOf(k,i).map(([r,c])=>b.grid[r][c]), ...b.lo[k][i]], off:hi.length};
  }
  const EXT=3;
  function writeLine(b,k,i,arr,off){
    const hi=[], lo=[], board=[null,null,null];
    arr.forEach((d,j)=>{ if(d===null) return; const p=j-off; if(p<0) hi[-p-1]=d; else if(p<3) board[p]=d; else lo[p-3]=d; });
    cellsOf(k,i).forEach(([r,c],p)=>{ b.grid[r][c]=board[p]; });
    // extension cells hold at most EXT digits per side; anything further out is discarded
    const cut = t => fill(t).slice(EXT).filter(x=>x!==null).length;
    const lost = cut(hi) + cut(lo);
    b.hi[k][i]=trim(fill(hi).slice(0,EXT)); b.lo[k][i]=trim(fill(lo).slice(0,EXT));
    return lost;
  }
  function digitsAt(b,k,i){ const {arr,off}=readLine(b,k,i), m=new Map(); arr.forEach((d,j)=>{ if(d!==null) m.set(j-off,d); }); return m; }
  // Digit codes: 0, 1 binary; 2, 3, 4 are balanced ternary 0, 1, T
  const isTern = d => d>=2;
  const val = d => d===0||d===2 ? 0 : d===1||d===3 ? 1 : -1;
  const encT = d => d===0 ? 2 : d===1 ? 3 : 4;
  // The number whose last digit sits at position p of the line, or null
  function numberAt(b,k,i,p){
    const {arr,off}=readLine(b,k,i), j=p+off;
    if(j<0 || j>=arr.length || arr[j]===null) return null;
    if(j+1<arr.length && arr[j+1]!==null) return null;
    let s=j; while(s>0 && arr[s-1]!==null) s--;
    return {arr, off, s, e:j, start:s-off, digits:arr.slice(s,j+1)};
  }
  function toBalanced(N){
    let v=0n; for(const d of N.digits) v=v*2n+BigInt(val(d));
    const bt=[]; let x=v;
    if(x===0n) bt.push(0);
    while(x>0n){ const r=x%3n; if(r===2n){ bt.unshift(-1); x=(x+1n)/3n; } else { bt.unshift(Number(r)); x/=3n; } }
    return {v, bt};
  }
  // value of a balanced-ternary number (T = -1; plain 0/1 read as 0/1), sign dropped, as binary digits
  function fromBalanced(N){
    let v=0n; for(const d of N.digits) v=v*3n+BigInt(val(d)); if(v<0n) v=-v;
    const bits=[]; let x=v; if(x===0n) bits.push(0); while(x>0n){ bits.unshift(Number(x%2n)); x/=2n; }
    return {v, bits};
  }
  function apply(b0,m){
    const b=cloneB(b0), info={};
    if(m.t==='place'){ b.grid[m.r][m.c]=m.d; return {b,info}; }
    if(m.t==='unconv'){
      // balanced ternary back to binary, ending in the same cell; a longer result grows to the left
      const N=numberAt(b,m.k,m.i,m.p), {v,bits}=fromBalanced(N);
      let arr=N.arr.slice(), off=N.off, e=N.e; for(let j=N.s;j<=N.e;j++) arr[j]=null;
      const need=bits.length-(e+1); if(need>0){ arr=Array(need).fill(null).concat(arr); off+=need; e+=need; }
      bits.forEach((d,t)=>{ arr[e-(bits.length-1-t)]=d; });
      info.cut=writeLine(b,m.k,m.i,arr,off);
      Object.assign(info, {value:v, src:N.digits, dst:bits});
      return {b,info};
    }
    if(m.t==='conv'){
      const N=numberAt(b,m.k,m.i,m.p), {v,bt}=toBalanced(N), arr=N.arr.slice();
      // right-aligned on the last digit; leading cells the shorter result doesn't reach become empty
      for(let j=N.s;j<=N.e;j++) arr[j]=null;
      bt.forEach((d,t)=>{ arr[N.e-(bt.length-1-t)]=encT(d); });
      info.cut = writeLine(b,m.k,m.i,arr,N.off);
      Object.assign(info, {value:v, src:N.digits, dst:bt.map(encT)});
      return {b,info};
    }
    const {k,i}=m, cells=cellsOf(k,i), lead=m.dir<0, {arr,off}=readLine(b,k,i);
    const [xr,xc]=cells[lead?0:2], [nr,nc]=cells[lead?2:0];
    info.left=b.grid[xr][xc];
    info.cut = writeLine(b,k,i,arr,off+(lead?1:-1));
    info.entered=b.grid[nr][nc];
    return {b,info};
  }
  function winLines(b){
    const out=[];
    const test=(cells,k,i)=>{ const v=cells.map(([r,c])=>b.grid[r][c]===null ? null : val(b.grid[r][c])); if((v[0]===0||v[0]===1) && v.every(x=>x===v[0])) out.push({k,i,d:v[0],cells}); };
    for(let i=0;i<3;i++){ test(cellsOf('row',i),'row',i); test(cellsOf('col',i),'col',i); }
    test([[0,0],[1,1],[2,2]],'diag',0); test([[0,2],[1,1],[2,0]],'diag',1);
    return out;
  }
  function evaluate(b,opts){
    const L=winLines(b), mine=d=>L.some(x=>x.d===d);
    const a=mine(opts.p1), c=mine(1-opts.p1);
    if(a&&c) return {type:'tie', lines:L};
    if(a) return {type:'win', player:0, lines:L};
    if(c) return {type:'win', player:1, lines:L};
    return null;
  }
  function newGame(opts){
    const board={grid:empty3(), hi:tapes(), lo:tapes()};
    return {opts:{p1:1, ...(opts||{})}, board, turn:0, keys:[key(board)], log:[], result:null};
  }
  const isFull = b => b.grid.every(r=>r.every(v=>v!==null));
  function check(st,m){
    if(st.result) return {ok:false, reason:'The game is over'};
    // a number counts as balanced ternary only if it contains a T; on a full board it can go back to binary
    if(m.t==='unconv'){
      const N=numberAt(st.board,m.k,m.i,m.p);
      if(!N) return {ok:false, reason:"That isn't the last digit of a number"};
      if(!N.digits.includes(4)) return {ok:false, reason:'Only a number with a T in it counts as balanced ternary'};
      if(!isFull(st.board)) return {ok:false, reason:'You can only convert back to binary when the board is full'};
    }
    const b=st.board;
    if(m.t==='place' && b.grid[m.r][m.c]!==null) return {ok:false, reason:'That cell is taken'};
    if(m.t==='place' && m.d!==(st.turn===0 ? st.opts.p1 : 1-st.opts.p1)) return {ok:false, reason:'You can only place your own digit'};
    if(m.t==='conv'){
      const N=numberAt(b,m.k,m.i,m.p);
      if(!N) return {ok:false, reason:"That isn't the last digit of a number"};
      if(N.digits.length<2) return {ok:false, reason:"Single-digit numbers can't convert"};
      // only a T blocks conversion; violet 0s and 1s read as binary digits
      if(N.digits.includes(4)) return {ok:false, reason:'That number has a T in it, so it can\'t convert'};
      if(N.digits.every(d=>val(d)===0)) return {ok:false, reason:'That number is 0, so it can\'t convert'};
    }
    if(m.t==='shift' && cellsOf(m.k,m.i).every(([r,c])=>b.grid[r][c]===null)) return {ok:false, reason:'There are no digits on the board in this line'};
    const res=apply(b,m), k=key(res.b);
    if(k===key(b)) return {ok:false, reason:'That move changes nothing', res};
    if(st.keys.length>=2 && k===st.keys[st.keys.length-2]) return {ok:false, reason:"That would undo your opponent's last move", res};
    return {ok:true, res};
  }
  function allMoves(st){
    const ms=[], b=st.board;
    for(let r=0;r<3;r++) for(let c=0;c<3;c++) if(b.grid[r][c]===null) ms.push({t:'place',r,c,d:st.turn===0 ? st.opts.p1 : 1-st.opts.p1});
    if(isFull(b)) for(const k of ['row','col']) for(let i=0;i<3;i++) for(const p of digitsAt(b,k,i).keys()) ms.push({t:'unconv',k,i,p});
    for(const k of ['row','col']) for(let i=0;i<3;i++){
      ms.push({t:'shift',k,i,dir:-1},{t:'shift',k,i,dir:1});
      for(const p of digitsAt(b,k,i).keys()) ms.push({t:'conv',k,i,p});
    }
    return ms;
  }
  function playRaw(st,m){
    const chk=check(st,m); if(!chk.ok) return {error:chk.reason};
    const {b,info}=chk.res;
    const ns={opts:st.opts, board:b, turn:1-st.turn, keys:[...st.keys, key(b)], log:[...st.log, {player:st.turn, m}], result:null};
    ns.result=evaluate(b,st.opts);
    if(!ns.result && !allMoves(ns).some(x=>check(ns,x).ok)) ns.result={type:'stuck', lines:[]};
    return {st:ns, info};
  }
  return {newGame, isFull, fromBalanced, check, playRaw, digitsAt, numberAt, toBalanced, isTern, allMoves};
})();
if (typeof module !== 'undefined') module.exports = Engine;
