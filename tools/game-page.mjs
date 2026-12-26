// Builds the game as it is now into a throw-away folder, serves it, opens it in the one browser and hands over the page.
//   await withGame({query: 'manual', width, height, dpr, show, dist}, async (page, url) => { ... })
import {build} from 'vite';
import {rm, mkdir, readdir, stat} from 'node:fs/promises';
import {join} from 'node:path';
import {withPage, ROOT} from './browser.mjs';
import {serve} from './serve.mjs';
export {ROOT};
const TMP = join(ROOT, 'node_modules/.sunset');
export async function buildGame(outDir, plain = false) { await build({root: ROOT, logLevel: 'error', build: {outDir, emptyOutDir: true, ...(plain ? {minify: false} : {})}}); return outDir; }
export async function withGame({query = 'manual', dist, wait = 120000, path = '', plain = false, ...o}, work) {
  await mkdir(TMP, {recursive: true});
  for (const d of await readdir(TMP)) { const f = join(TMP, d); if (Date.now() - (await stat(f)).mtimeMs > 3 * 3600e3) await rm(f, {recursive: true, force: true}); }   // left over from a run that was stopped
  const out = dist ?? join(TMP, 'b' + process.pid); if (!dist) await buildGame(out, plain);
  const s = await serve(out);
  try {
    return await withPage(o, async page => {
      const t0 = Date.now(); await page.goto(s.url + path + (query ? '?' + query : ''));
      // an error while the game builds itself means it will never be ready: say so after a few seconds instead of waiting two minutes
      const ready = () => page.evaluate(() => window.__game?.ready === true).catch(() => false); let failed = 0;
      while (!(await ready())) { if (Date.now() - t0 > wait) throw new Error('the game was not ready after ' + wait / 1000 + ' s'); if (page.errors.length && !failed) failed = Date.now(); if (failed && Date.now() - failed > 6000 && page.errors.some(e => /Error/.test(e) && /\bat\b/.test(e))) throw new Error('the game stopped while it was starting: ' + page.errors[0].slice(0, 300)); await page.waitForTimeout(100); }
      page.loadedIn = Date.now() - t0;
      return await work(page, s.url);
    });
  } finally { s.close(); if (!dist) await rm(out, {recursive: true, force: true}); }
}
