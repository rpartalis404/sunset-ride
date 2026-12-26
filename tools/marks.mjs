// The small pictures of the page "Go to" (src/game/goto.js): one for every landmark, by the game's own camera on a clear Monday evening. node tools/marks.mjs [--only tea,concourse]     -> public/marks/<id>.jpg, 400 x 250
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {withGame, ROOT} from './game-page.mjs';
import {snap} from './sheet.mjs';
import {LANDMARKS} from '../src/rules/landmarks.js';
const i = process.argv.indexOf('--only'), only = i > 0 ? process.argv[i + 1].split(',') : null, OUT = join(ROOT, 'public/marks'); await mkdir(OUT, {recursive: true});
await withGame({query: 'manual&whole&sea', width: 1280, height: 800, dpr: 1}, async page => { page.setDefaultTimeout(0);
  await page.evaluate(() => { for (const id of ['still', 'sign', 'words']) document.getElementById(id)?.remove(); window.tick = () => new Promise(r => requestAnimationFrame(r)); });
  for (const m of LANDMARKS.flatMap(r => r.list)) { if (only && !only.includes(m.id)) continue;
    await page.evaluate(async m => { const g = window.__game, sea = m.place === 'sea', p = g.places[m.place]; g.set({fog: 0, day: 0, hour: null, cam: null, view: null, player: 'nobody'}); if (sea) { g.enter('sea', m.at * p.course.end / p.course.whole); p.ride.waits = false; p.ride.go0 = true; } else g.set({place: m.place, at: m.see, v: 9}); g.state.driver = () => ({}); const run = async (s, blind) => { for (let k = 0; k < s * 60; k++) { g.state.blind = blind && k % 40 !== 0; g.frame(1 / 60); if (!g.state.blind) await window.tick(); } g.state.blind = false; };
      if (!sea) await run(.9); else if (m.id === 'beach') await run(5); else { for (let k = 0; k < 60 && !(p.ride.part === 'wave' && p.ride.mode === 'wave' && p.ride.pt > 7); k++) await run(1, true); if (m.id === 'wave4') for (let k = 0; k < 40 && !p.ride.hollow; k++) await run(.5, true); await run(1.2); } }, m);
    const jpg = await snap(page, 92), big = join(OUT, m.id + '.jpg'); await writeFile(big, jpg); execFileSync('sips', ['-Z', '400', '-s', 'formatOptions', '80', big], {stdio: 'ignore'}); console.log(m.id); }
  console.log(JSON.stringify(page.errors.slice(0, 3))); });
