// Bit Shift Tac Toe: computer player. Alpha-beta search, scoring open two- and one-in-a-rows on the board.
const AI = (() => {
  const val=d=>d===null?null:(d===0||d===2?0:d===1||d===3?1:-1);
  const LINES=[[[0,0],[0,1],[0,2]],[[1,0],[1,1],[1,2]],[[2,0],[2,1],[2,2]],[[0,0],[1,0],[2,0]],[[0,1],[1,1],[2,1]],[[0,2],[1,2],[2,2]],[[0,0],[1,1],[2,2]],[[0,2],[1,1],[2,0]]];
  function heur(b,w){ let s=0; for(const L of LINES){ const v=L.map(([r,c])=>val(b.grid[r][c]));
    const mine=v.filter(x=>x===w).length, opp=v.filter(x=>x===1-w).length, blk=v.filter(x=>x===-1).length;
    if(!opp&&!blk) s+= mine===2?10:mine===1?1:0; if(!mine&&!blk) s-= opp===2?12:opp===1?1:0; } return s; }
  const legal = st => Engine.allMoves(st).filter(m=>Engine.check(st,m).ok);
  const digitOf = (st,p) => p===0 ? st.opts.p1 : 1-st.opts.p1;
  function search(st,depth,w,alpha,beta){
    if(st.result){ if(st.result.type==='win'){ const wd=digitOf(st,st.result.player); return wd===w ? 1000+depth : -1000-depth; } return 0; }
    if(depth===0) return heur(st.board,w);
    const me = digitOf(st,st.turn)===w; let best = me?-1e9:1e9;
    for(const m of legal(st)){ const v=search(Engine.playRaw(st,m).st,depth-1,w,alpha,beta);
      if(me){ if(v>best)best=v; if(best>alpha)alpha=best; } else { if(v<best)best=v; if(best<beta)beta=best; } if(alpha>=beta)break; }
    return best;
  }
  function choose(st,depth){
    const w=digitOf(st,st.turn); let best=null, bv=-Infinity;
    for(const m of legal(st)){ const v=search(Engine.playRaw(st,m).st,depth-1,w,-1e9,1e9)+Math.random()*0.01; if(v>bv){ bv=v; best=m; } }
    return best;
  }
  return {choose};
})();
