// The end of a ride, picture by picture: node tools/end.mjs OUT '{"place":"street","fog":0}' 10,30,40,...   (seconds after the ride has stopped; runs the time between without drawing)
import {mkdir} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {withGame, ROOT} from './game-page.mjs';
import {sheet, snap} from './sheet.mjs';
const [o = 'shots/shore/end', set = '{}', at = '6,14,24,31,37,41,44,47,52,58'] = process.argv.slice(2), out = join(ROOT, o), S = {place: 'street', hour: null, player: 'nobody', ...JSON.parse(set)};
await mkdir(dirname(out), {recursive: true});
await withGame({query: 'manual', width: 1280, height: 720}, async page => { const L = [];
  await page.evaluate(S => { const g = window.__game; g.set({...S, at: g.places[S.place].course.end - 9, v: 6}); g.state.blind = true; for (let i = 0; i < 2400 && !g.ending.on; i++) g.frame(1 / 60); }, S);
  for (const t of at.split(',').map(Number)) { const r = await page.evaluate(async t => { const g = window.__game; g.state.blind = true; while (g.ending.on && g.ending.t < t - .05) g.frame(1 / 60); g.state.blind = false; for (let i = 0; i < 3; i++) g.frame(1 / 60); await new Promise(r => requestAnimationFrame(r)); g.frame(1e-6); await g.picture.renderer.backend.device.queue.onSubmittedWorkDone(); return {...g.report(), end: g.ending.t}; }, t); L.push({jpg: await snap(page, 88), label: `${r.end.toFixed(1)} s after the stop  sun ${r.hour}  ${r.pose}`}); }
  await sheet(page, L, out + '.jpg', {cols: 2, width: 960}); console.log(out + '.jpg', L.length, 'pictures', page.errors.slice(0, 3)); });
