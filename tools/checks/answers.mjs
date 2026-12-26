// In the page: how many pictures after a key does the body move, and does anything ever jump between two pictures?  node tools/checks/answers.mjs
import {withGame} from '../game-page.mjs';
import {Checks} from './lib.mjs';
const k = new Checks('answers and smooth motion, in the page', 'node tools/checks/answers.mjs');
await withGame({query: 'manual&loop=4381,4712', width: 640, height: 360, dpr: 1, alone: true}, async page => {
  const quick = await page.evaluate(() => {
    const g = window.__game; g.state.blind = true; const body = () => { const {J} = g.body.rider, o = []; for (const n of ['hip', 'chest', 'head']) o.push(...J[n].toArray()); for (const n of ['wrist', 'knee', 'ankle']) for (const v of J[n]) o.push(...v.toArray()); o.push(...J.qh.toArray().map(x => x * .3)); o.push(g.runner.shown.x - g.ride.c.way.x[0], g.runner.shown.y, g.runner.shown.z); return o; };
    const run = (held, from, at) => { g.set({at, v: 8.5}); const o = []; g.state.driver = () => o.length >= from ? held : from2; for (let i = 0; i < from + 12; i++) { g.frame(1 / 60); o.push(body()); } g.state.driver = null; return o; }; let from2 = {};
    const first = (a, b, from) => { for (let i = from; i < a.length; i++) { let m = 0; for (let j = 0; j < a[i].length; j++) m = Math.max(m, Math.abs(a[i][j] - b[i][j])); if (m > .006) return i - from + 1; } return 99; };
    const still = run({}, 40, 4500), out = {}; out['Space down'] = first(run({sink: true}, 40, 4500), still, 40); out['A'] = first(run({lean: -1}, 40, 4500), still, 40); out['D'] = first(run({lean: 1}, 40, 4500), still, 40);
    from2 = {sink: true}; const low = run({sink: true}, 40, 4500); out['Space up'] = first(run({}, 40, 4500), low, 40); from2 = {}; return out;
  });
  for (const n in quick) k.ok(`pictures until the body moves after ${n}`, quick[n], 1, 3);
  const jumps = await page.evaluate(() => {
    const g = window.__game, V = g.THREE.Vector3, c = g.picture.camera, o = {cam: 0, turn: 0, head: 0, hand: 0, board: 0}, at = {}; g.set({at: 4381, v: 8}); let last = null; const wp = v => v.clone().applyMatrix4(g.body.group.matrix);
    for (const [who, seed] of [['random', 5], ['inStep', 6], ['random', 7], ['nobody', 1]]) { g.set({at: 4381, v: 8, player: who, seed}); last = null; for (let i = 0; i < 1500; i++) { const s0 = g.ride.s; g.frame(1 / 60); const now = {cam: c.position.clone(), dir: c.getWorldDirection(new V()), head: wp(g.body.rider.J.head), hand: wp(g.body.rider.J.wrist[0]), board: wp(new V().setFromMatrixPosition(g.body.board.frame))}; if (g.ride.s < s0) { last = null; continue; }
      if (last?.v) { const v = {}; for (const n of ['cam', 'head', 'hand', 'board']) { v[n] = now[n].clone().sub(last[n]); const d = v[n].distanceTo(last.v[n]); if (d > o[n]) { o[n] = d; at[n] = who + ' ' + g.ride.s.toFixed(0) + ' ' + g.body.name; } } const t = now.dir.angleTo(last.dir) * 57.3; if (t > o.turn) { o.turn = t; at.turn = who + ' ' + g.ride.s.toFixed(0) + ' ' + g.body.name; } now.v = v; } else if (last) { now.v = {}; for (const n of ['cam', 'head', 'hand', 'board']) now.v[n] = now[n].clone().sub(last[n]); } last = now; } }
    g.state.driver = null; g.state.blind = false; return {o, at};
  });
  k.ok('camera: largest change of its step from picture to picture', jumps.o.cam, 0, .07, ' m', jumps.at.cam); k.ok('camera: largest turn in one picture', jumps.o.turn, 0, 2.5, ' degrees', jumps.at.turn); k.ok('head: largest change of its step (a rise starts at 5 m/s)', jumps.o.head, 0, .24, ' m', jumps.at.head); k.ok('left hand: largest change of its step', jumps.o.hand, 0, .28, ' m', jumps.at.hand); k.ok('board: largest change of its step', jumps.o.board, 0, .15, ' m', jumps.at.board);
  k.ok('errors in the page', page.errors.length, 0, 0);
});
process.exit(k.save() ? 1 : 0);
