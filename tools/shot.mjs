// Takes pictures of the game:  node tools/shot.mjs [--size 1440x810] [--out shots/step1] [--query manual] name '{"hour":5,"fog":0}' [name '{...}' ...]
// Each {...} goes to window.__game.set() before the picture. Prints the time, triangles and draws of each.
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {withGame, ROOT} from './game-page.mjs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const [width, height] = opt('size', '1440x810').split('x').map(Number), out = join(ROOT, opt('out', 'shots/now')), query = opt('query', 'manual'), dpr = +opt('dpr', 1), gpu = args.includes('--gpu') && args.splice(args.indexOf('--gpu'), 1);
await mkdir(out, {recursive: true});
await withGame({query, width, height, dpr}, async page => {
  console.log('ready after', (page.loadedIn / 1000).toFixed(1), 's');
  for (let i = 0; i < args.length; i += 2) {
    const t0 = Date.now(), set = JSON.parse(args[i + 1] ?? '{}'), said = await page.evaluate(async s => { const g = window.__game, tick = () => new Promise(r => requestAnimationFrame(() => setTimeout(r))), r = await g.set(s); for (let i = 0; i < 2; i++) { await tick(); g.draw(); } await g.picture.renderer.backend.device.queue.onSubmittedWorkDone(); return r ?? null;   /* a pass draws once per tick of the browser: what the last frame of set() wanted shows only now */ }, set);
    await page.waitForTimeout(60); await page.screenshot({path: join(out, args[i] + '.jpg'), type: 'jpeg', quality: 90});
    const st = await page.evaluate(() => window.__game.picture.stats); console.log(args[i].padEnd(22), ((Date.now() - t0) / 1000).toFixed(2) + ' s', (st.triangles / 1e6).toFixed(2) + ' M triangles', st.draws + ' draws', said ? JSON.stringify(said).slice(0, 400) : '');
    if (gpu) console.log('   gpu', JSON.stringify(await page.evaluate(() => window.__game.picture.gpu(k => window.__game.draw(2 + k * .05)))));
  }
  if (page.errors.length) { console.log(page.errors.length + ' errors'); process.exitCode = 1; }
});
