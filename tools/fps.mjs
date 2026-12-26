// Pictures a second, the honest way: the game rides by itself in real time and every picture's length is written down.
//   node tools/fps.mjs [--size 1440x810] [--dpr 1.84] [--seconds 8] [--show] '{"place":"park","at":2170}' ['{...}' ...]
// "skip": 20 in a set passes over the first 20 seconds of the ride unseen.
// The default is 2650 x 1490 pixels: 1.5 times a full window on this Mac, which is the room to spare that step 3 asks for.
// --save "name" writes the result into checks.json: 60 a second, 99 in 100 under 20 ms, none over 50 ms.
import {withGame} from './game-page.mjs';
import {Checks} from './checks/lib.mjs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, show = args.includes('--show') && !!args.splice(args.indexOf('--show'), 1);
const [width, height] = opt('size', '1440x810').split('x').map(Number), query = opt('query', 'manual&whole'), dpr = +opt('dpr', 1.84), seconds = +opt('seconds', 8), save = opt('save', '');
export const ride = async (page, set, seconds) => page.evaluate(async ({set, seconds}) => {
  const g = window.__game; g.set({player: 'nobody', view: null, cam: null, ...set}); if (set.skip) { g.state.blind = true; for (let i = 0; i < set.skip * 60; i++) g.frame(1 / 60); g.state.blind = false; } for (let i = 0; i < 20; i++) { g.frame(1 / 60); await new Promise(r => requestAnimationFrame(r)); }
  const D = new Float64Array(seconds * 200), J = new Float64Array(seconds * 200), S = new Float64Array(seconds * 200); let n = 0, last = 0, t0 = 0, tri = 0, draws = 0;
  await new Promise(ok => { const loop = ms => { if (last) { D[n] = ms - last; S[n] = g.ride.s; n++; } else t0 = ms; const dt = last ? Math.min(.1, (ms - last) / 1000) : 1 / 60; last = ms; const a = performance.now(); g.frame(dt); J[n] = performance.now() - a; tri = Math.max(tri, g.picture.stats.triangles); draws = Math.max(draws, g.picture.stats.draws); if (ms - t0 < seconds * 1000) requestAnimationFrame(loop); else ok(); }; requestAnimationFrame(loop); });
  const d = Array.from(D.subarray(0, n)), j = Array.from(J.subarray(1, n)).sort((a, b) => a - b), q = d.slice().sort((a, b) => a - b), late = []; d.forEach((v, i) => { if (v > 20) late.push([+v.toFixed(0), +S[i].toFixed(0)]); });
  return {fps: +(1000 * n / d.reduce((a, b) => a + b, 0)).toFixed(1), p50: +q[n >> 1].toFixed(1), p99: +q[n * .99 | 0].toFixed(1), max: +q[n - 1].toFixed(1), late: late.length, of: n, js50: +j[j.length >> 1].toFixed(1), js99: +j[j.length * .99 | 0].toFixed(1), tri, draws, to: +g.ride.s.toFixed(0), built: globalThis.__built, at: late.slice(0, 8)};
}, {set, seconds});
if (process.argv[1].endsWith('fps.mjs')) await withGame({query, width, height, dpr, show, alone: true}, async page => {
  const C = save && new Checks(save, `node tools/fps.mjs at ${Math.round(width * dpr)} x ${Math.round(height * dpr)} pixels, ${seconds} s each`);
  for (const a of args) { const b0 = await page.evaluate(() => globalThis.__built), r = await ride(page, JSON.parse(a), seconds); console.log(a, '\n  ', r.fps + ' a second,', 'median ' + r.p50 + ' ms, 99 in 100 under ' + r.p99 + ', longest ' + r.max + ', later than 20 ms: ' + r.late + ' of ' + r.of, JSON.stringify(r.at), '\n  ', 'script ' + r.js50 + ' ms (99 %: ' + r.js99 + '), ' + (r.tri / 1e6).toFixed(2) + ' M triangles, ' + r.draws + ' draws, programs built ' + (r.built - b0)); if (C) { C.ok(a + ' pictures a second', r.fps, 59.4, 121); C.ok(a + ' 99 in 100 under', r.p99, 0, 20, ' ms'); C.ok(a + ' longest', r.max, 0, 50, ' ms'); C.ok(a + ' script', r.js50, 0, 9, ' ms'); } }
  if (C) C.save();
  if (page.errors.length) console.log(page.errors.slice(0, 4));
});
