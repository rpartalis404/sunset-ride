// DO ONE'S EYES KNOW THE BLOCK? Pictures of whole blocks as they stand in the game, seen from the opposite curb, with every sign and every street name hidden.
//   node tools/blocks.mjs [--out shots/blocks] [--blocks "Judah, 45th to 46th, south side;Kirkham, 33rd to 34th, north side"] [--signs] [--fog]      one strip per block, 1.jpg, 2.jpg ... and key.json with the answers
// Somebody who has never seen the code gets the strips and a list of real blocks and says which is which.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {withGame, ROOT} from './game-page.mjs';
import {sheet, snap} from './sheet.mjs';
import {W} from '../src/shared/frame.js';
const arg = (n, or) => { const i = process.argv.indexOf('--' + n); return i < 0 ? or : process.argv[i + 1]; }, has = n => process.argv.includes('--' + n), out = join(ROOT, arg('out', 'shots/blocks')), rows = JSON.parse(await readFile(join(ROOT, 'data/fronts.json'), 'utf8')), F = Array.isArray(rows) ? rows : rows.rows, all = new Map(); for (const f of F) { if (!all.has(f.block)) all.set(f.block, []); all.get(f.block).push(f); }
const known = [...all].filter(([, l]) => l.length > 2 && l.every(f => f.look) && /^(Judah|Kirkham)/.test(l[0].block)).map(([b]) => b), pick = arg('blocks', '') ? arg('blocks').split(';').map(s => s.trim()) : known.map((b, i) => [Math.sin(i * 7.13 + 3) * 1e4 % 1, b]).sort((a, b) => a[0] - b[0]).slice(0, 10).map(q => q[1]), key = {}; await mkdir(out, {recursive: true}); console.log(known.length, 'blocks with a full table');
await withGame({query: 'manual&whole', width: 1120, height: 700, dpr: 1}, async page => { page.setDefaultTimeout(0); let n = 0;
  await page.evaluate(({signs}) => { const g = window.__game; window.tick = () => new Promise(r => requestAnimationFrame(r)); if (!signs) g.scene.traverse(o => { if (/sign|plates|letters/i.test(o.name || '')) o.userData.off = true; }); g.state.driver = () => ({}); }, {signs: has('signs')});
  for (const b of pick) { const l = all.get(b); if (!l) { console.log('no such block:', b); continue; } const judah = /^Judah/.test(b), mid = judah ? 207.3 : 0, north = l[0].side === 'N', a0 = Math.min(...l.map(f => f.a0)), a1 = Math.max(...l.map(f => f.a1)), many = Math.max(2, Math.round((a1 - a0) / 24)), pics = [];
    for (let k = 0; k < many; k++) { const a = a0 + (a1 - a0) * (k + .5) / many, eye = W(a, mid + (north ? -1 : 1) * (judah ? 9.6 : 8.4), 0), to = W(a, mid + (north ? 1 : -1) * 14, 0), s = judah ? a + 4596.6 : a + 4389;
      await page.evaluate(async ({s, eye, to, fog, away}) => { const g = window.__game; g.set({place: 'street', at: Math.min(6100, s + away), fog, day: 0, hour: 4.6, v: 0}); const y = g.course.base(eye[0], eye[2], s); g.state.cam = [eye[0], y + 1.75, eye[2], to[0], y + 3.6, to[2], 56]; for (let i = 0; i < 6; i++) { g.frame(i < 3 ? 1 / 60 : 1e-6); await window.tick(); } }, {s, eye, to, fog: has('fog') ? 1 : 0, away: 26}); pics.push({jpg: await snap(page, 88)}); }
    if (north) { /* seen from the south side west lies on the left: the ride goes from right to left */ pics.reverse(); } n++; key[n] = b; await sheet(page, pics, `${out}/${n}.jpg`, {cols: many, width: 640, gap: 2}); console.log(n, b, many + ' pictures'); }
  await writeFile(`${out}/key.json`, JSON.stringify(key, null, 1)); console.log(page.errors.slice(0, 3)); });
