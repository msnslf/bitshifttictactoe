// Runs the computer's search off the main thread (served over http only; game.js falls back otherwise).
importScripts('engine.js', 'ai.js');
onmessage = e => {
  const {st, depth, gen} = e.data;
  postMessage({gen, m: AI.choose(st, depth)});
};
