// Opens the sample pages of reference/ and saves pictures of them:  node tools/look-samples.mjs name url-query [name url-query ...]
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {withPage, ROOT} from './browser.mjs';
const out = join(ROOT, 'shots/samples'); await mkdir(out, {recursive: true});
const server = createServer(async (q, r) => { try { const f = new URL(q.url, 'http://x').pathname.slice(1); r.setHeader('content-type', f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.end(await readFile(join(ROOT, 'reference', f))); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r)); const base = `http://127.0.0.1:${server.address().port}/`, jobs = process.argv.slice(2);
await withPage({width: 1440, height: 810}, async page => {
  for (let i = 0; i < jobs.length; i += 2) { const t0 = Date.now(); await page.goto(base + jobs[i + 1]); await page.waitForFunction(() => window.ready === true || window.ready?.then === undefined && window.ready, null, {timeout: 120000}).catch(() => console.log('no ready flag', jobs[i])); await page.waitForTimeout(700); await page.screenshot({path: join(out, jobs[i] + '.jpg'), type: 'jpeg', quality: 88}); console.log(jobs[i], ((Date.now() - t0) / 1000).toFixed(1) + ' s'); }
});
server.close();
