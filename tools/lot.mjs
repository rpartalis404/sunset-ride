// PICTURES BY LOT for somebody who has never seen the game: half in fog, new places in each round, always through the game's own camera while the ride goes on.
//   node tools/lot.mjs --round 1 [--n 20] [--only street:4105-6261] [--size 1440x810]
// Writes shots/lot/<round>/01.jpg ... and, one folder higher so that the stranger does not meet it, <round>-key.json: which picture was taken where. The same round gives the same places again.
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {withGame, ROOT} from './game-page.mjs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, round = +opt('round', 1), n = +opt('n', 20), [width, height] = opt('size', '1440x810').split('x').map(Number), only = opt('only', ''), out = join(ROOT, 'shots/lot', String(round));
let seed = round * 7919 + 17; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, WHERE = only ? only.split(',').map(q => { const [p, r] = q.split(':'), [a, b] = r.split('-').map(Number); return [p, a, b]; }) : [['street', 20, 6240], ['park', 20, 5780], ['sea', 6, 300]], sum = WHERE.length;
// one after the other through the ranges, each in as many equal pieces as it gets pictures: no two pictures of the same corner
const L = Array.from({length: n}, (_, i) => { const w = i % sum, [place, a, b] = WHERE[w], many = Math.ceil((n - w) / sum), k = Math.floor(i / sum), at = a + (b - a) * (k + rnd()) / many; return {place, at: Math.round(at), fog: (k + w) % 2, day: Math.floor(rnd() * 5), player: ['nobody', 'inStep', 'random'][Math.floor(rnd() * 3)], seed: Math.floor(rnd() * 1000), run: 1.2 + rnd() * 1.8}; });
await mkdir(out, {recursive: true}); const key = [];
await withGame({query: 'manual' + (WHERE.some(w => w[0] === 'sea') ? '&sea' : '') + (WHERE.some(w => w[0] === 'east') ? '&whole' : ''), width, height}, async page => {
  // the order is shuffled as well, so that neighbors in the list are not neighbors in the city
  const order = L.map((_, i) => i).sort(() => rnd() - .5); for (let k = 0; k < order.length; k++) { const q = L[order[k]], {at, run, ...set} = q;
    const r = await page.evaluate(async ({set, at, run, sea}) => { const g = window.__game; await g.set({...set, hour: null, view: null, cam: null, at: sea ? 0 : at}); if (!sea) g.begin(at, {v: 8}); const N = Math.round((sea ? at : run) * 60); for (let i = 0; i < N; i++) { g.state.blind = i < N - 4 && !(sea && i % 45 === 44); g.frame(1 / 60); if (!g.state.blind) await new Promise(r => requestAnimationFrame(r)); } /* at sea it draws along the way: the wave's own pictures are made while drawing */ g.state.blind = false; await new Promise(r => requestAnimationFrame(r)); g.frame(1e-6); await g.picture.renderer.backend.device.queue.onSubmittedWorkDone(); return g.report(); }, {set, at, run, sea: q.place === 'sea'});
    const name = String(k + 1).padStart(2, '0'); await page.waitForTimeout(60); await page.screenshot({path: join(out, name + '.jpg'), type: 'jpeg', quality: 90}); key.push({picture: name, ...q, s: +(r.s ?? 0).toFixed(0), pose: r.pose, hour: r.hour}); console.log(name, JSON.stringify(key.at(-1)).slice(0, 200)); }
  if (page.errors.length) { console.log(page.errors.length + ' errors', page.errors.slice(0, 2)); process.exitCode = 1; }
});
await writeFile(join(ROOT, 'shots/lot', round + '-key.json'), JSON.stringify(key, null, 1)); console.log(out);
