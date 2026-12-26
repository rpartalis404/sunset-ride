// A contact sheet of the ride through the game's own camera.
//   node tools/film.mjs --out shots/step3/woods [--query manual&whole] [--every 1 | --meters 200] [--n 16] [--cols 4] [--width 720] '{"place":"park","at":2170,"player":"inStep","seed":3}'
// Several places in one session: give several sets, each with its own meters: '{"place":"street","list":[30,150,400]}' '{"place":"park","fog":1,"list":[830,1617]}'
// --every: seconds between two pictures (rides on). --meters: jumps along the line instead, letting 1.5 s pass at each stop.
import {mkdir} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {withGame, ROOT} from './game-page.mjs';
import {sheet, snap} from './sheet.mjs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, out = join(ROOT, opt('out', 'shots/now/film')), query = opt('query', 'manual&whole'), every = +opt('every', 1), meters = +opt('meters', 0), n = +opt('n', 16), cols = +opt('cols', 4), width = +opt('width', 720), sets = (args.length ? args : ['{}']).map(a => JSON.parse(a));
await mkdir(dirname(out), {recursive: true});
await withGame({query, width: 1280, height: 720}, async page => {
  const L = [], t0 = Date.now(); for (const {list, ...set} of sets) { await page.evaluate(s => window.__game.set({player: 'nobody', ...s}), set);
  for (let i = 0; i < (list?.length ?? n); i++) {
    const r = await page.evaluate(async ({k, at, run}) => { const g = window.__game; if (at !== null) g.begin(at, {v: 8}); for (let i = 0; i < k; i++) { g.state.blind = i < k - 3; g.frame(1 / 60); } g.state.blind = false; await new Promise(r => requestAnimationFrame(r)); g.frame(1e-6); await g.picture.renderer.backend.device.queue.onSubmittedWorkDone(); return g.report(); }, {k: Math.round((meters || list ? 1.5 : every) * 60), at: list ? list[i] : meters ? (set.at ?? 0) + i * meters : null});
    L.push({jpg: await snap(page, 82), label: `${r.place} ${r.s.toFixed(0)} m  ${r.v.toFixed(1)} m/s  ${r.pose}${r.air ? ' air' : ''}  sun ${r.hour}  fog ${r.fog}`});
  } }
  await sheet(page, L, out + '.jpg', {cols, width}); console.log(out + '.jpg', L.length, 'pictures', ((Date.now() - t0) / 1000).toFixed(0) + ' s', page.errors.slice(0, 3));
});
