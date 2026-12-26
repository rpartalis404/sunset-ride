// npm run bake: turns the map downloads in data/ into the small files in public/bake/. Order matters: every file is made from the ones before it.
// The last one, seen.bin (what can be seen from where), needs the finished game and a browser: node tools/bake-seen.mjs
import {spawn} from 'node:child_process';
const run = f => new Promise((ok, no) => { const t = Date.now(), p = spawn(process.execPath, [new URL(`./bake-${f}.mjs`, import.meta.url).pathname.replaceAll('%20', ' ')], {stdio: ['ignore', 'pipe', 'inherit']}); let o = ''; p.stdout.on('data', d => o += d); p.on('exit', c => { console.log(`${f.padEnd(8)} ${((Date.now() - t) / 1000).toFixed(1)} s  ${o.trim().split('\n').pop()}`); c ? no(Error('bake-' + f + ' failed')) : ok(); }); });
for (const f of ['street', 'shore', 'lines', 'roads', 'ground', 'woods']) await run(f);
await Promise.all([run('upper'), run('far'), run('map')]);
