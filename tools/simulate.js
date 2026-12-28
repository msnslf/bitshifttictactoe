// Balance tester: node tools/simulate.js [--games 40] [--lookahead 3] [--random 0..1 chance of a random move] [--cap 100 moves before a stall]
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js/engine.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/ai.js'), 'utf8');
const {Engine, AI} = new Function('module', src + '\nreturn {Engine, AI};')({});

const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? +process.argv[i + 1] : def; };
const GAMES = arg('games', 40), DEPTH = arg('lookahead', 3), RANDOM = arg('random', 0), CAP = arg('cap', 100);

const stats = {firstWins: 0, secondWins: 0, ones: 0, zeros: 0, ties: 0, stalled: 0, moves: 0, kinds: {}};
for(let g = 0; g < GAMES; g++){
  // alternate which digit moves first
  let st = Engine.newGame({p1: g % 2}), n = 0;
  while(!st.result && n < CAP){
    const legal = Engine.allMoves(st).filter(m => Engine.check(st, m).ok);
    if(!legal.length) break;
    const m = Math.random() < RANDOM ? legal[Math.random() * legal.length | 0] : AI.choose(st, DEPTH);
    stats.kinds[m.t] = (stats.kinds[m.t] || 0) + 1;
    st = Engine.playRaw(st, m).st; n++;
  }
  stats.moves += n;
  if(!st.result){ stats.stalled++; continue; }
  if(st.result.type !== 'win'){ stats.ties++; continue; }
  const p = st.result.player, digit = p === 0 ? st.opts.p1 : 1 - st.opts.p1;
  p === 0 ? stats.firstWins++ : stats.secondWins++;
  digit === 1 ? stats.ones++ : stats.zeros++;
  process.stdout.write('.');
}
console.log(`\n${GAMES} games, look-ahead ${DEPTH}, random ${RANDOM}, cap ${CAP}`);
console.log(`first mover won ${stats.firstWins}, second ${stats.secondWins} | 1s won ${stats.ones}, 0s ${stats.zeros} | ties ${stats.ties}, stalled ${stats.stalled}`);
console.log(`average length ${(stats.moves / GAMES).toFixed(1)} moves; move types used:`, stats.kinds);
