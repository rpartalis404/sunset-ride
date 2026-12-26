// npm run check: all rides and measurements. The rules run side by side (they need no browser), the page checks one after the other. Results: checks.json
//   node tools/check.mjs [rules | page | name of one file in tools/checks]
import {spawn} from 'node:child_process';
import {existsSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const DIR = fileURLToPath(new URL('./checks/', import.meta.url)), what = process.argv[2] ?? 'all', files = readdirSync(DIR).filter(f => f.endsWith('.mjs') && f !== 'lib.mjs');
const run = (f, ...a) => new Promise(ok => { const p = spawn(process.execPath, [DIR + f, ...a]); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('exit', c => { console.log(`\n== ${f} ${a.join(' ')}\n${o.split('\n').filter(l => /^FAIL|^all|^\d+ of|rror/.test(l)).join('\n') || o.trim().split('\n').slice(-3).join('\n')}`); ok(c); }); });
const raw = existsSync(DIR + '../../data/raw'); if (!raw) console.log('Without the downloaded records of the city (node reference/fetch-map.mjs) the comparison with the real place, truth.mjs, is left out.');
const RULES = [['skate.mjs'], ['skate.mjs', 'blocks'], ['trail.mjs'], ['trail.mjs', 'woods'], ['trail.mjs', 'east'], ['surf.mjs'], ['truth.mjs']].filter(([f]) => files.includes(f) && (raw || f !== 'truth.mjs')), PAGE = files.filter(f => f !== 'truth.mjs' && !RULES.some(([r]) => r === f)); let bad = 0;
if (what === 'all' || what === 'rules') bad += (await Promise.all(RULES.map(a => run(...a)))).filter(Boolean).length;
if (what === 'all' || what === 'page') for (const f of PAGE) bad += (await run(f)) ? 1 : 0;
if (files.includes(what + '.mjs')) bad += (await run(what + '.mjs', ...process.argv.slice(3))) ? 1 : 0;
process.exitCode = bad ? 1 : 0;
