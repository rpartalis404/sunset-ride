// Starts the finished game: a small server only this Mac can see, always on the same port (or saved evenings would be lost), then the page in Chrome.
// Play.command runs this. If the game is already being served, it only opens the page.
import {serve} from './serve.mjs';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const DIST = join(dirname(fileURLToPath(import.meta.url)), '../dist'), PORT = 4826, quiet = process.argv.includes('--quiet');
const ours = async port => { try { const r = await fetch(`http://127.0.0.1:${port}/`, {signal: AbortSignal.timeout(1500)}); return /<title>Sunset Ride/.test(await r.text()); } catch { return false; } };
const show = url => { if (quiet) return; const p = spawn('open', ['-a', 'Google Chrome', url], {stdio: 'ignore'}); p.on('exit', code => { if (code) spawn('open', [url], {stdio: 'ignore'}); }); };
if (!existsSync(join(DIST, 'index.html'))) { console.log('The game has not been built yet: run  npm install  and  npx vite build  in this folder first.'); process.exit(1); }
if (await ours(PORT)) { console.log('Sunset Ride is already running. Opening it.'); show(`http://127.0.0.1:${PORT}/`); }
else {
  let s; try { s = await serve(DIST, PORT); } catch { s = await serve(DIST, 0); }   // somebody else has the port: any free one
  console.log(`\n  Sunset Ride is running at ${s.url}\n  Leave this window open while you ride. Close it to stop.\n`); show(s.url);
}
