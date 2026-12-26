// Puts many pictures on one sheet.  await sheet(page, [{jpg: Buffer, label}], 'shots/x.jpg', {cols: 4, width: 480})
import {writeFile, mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
export async function sheet(page, pics, out, {cols = 4, width = 480, gap = 4} = {}) {
  const p = await page.context().newPage(); try {
    await p.setViewportSize({width: cols * (width + gap), height: 800});
    await p.setContent(`<body style="margin:0;background:#111;width:${cols * (width + gap)}px;display:flex;flex-wrap:wrap;align-content:flex-start;align-items:flex-start;gap:${gap}px;font:600 15px sans-serif">${pics.map(q => `<div style="position:relative;width:${width}px"><img style="width:100%;display:block" src="data:image/jpeg;base64,${q.jpg.toString('base64')}">${q.label ? `<span style="position:absolute;left:6px;top:4px;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000">${q.label}</span>` : ''}</div>`).join('')}</body>`);
    await p.waitForFunction(() => [...document.images].every(i => i.complete)); const h = await p.evaluate(() => document.body.scrollHeight); await p.setViewportSize({width: cols * (width + gap), height: h}); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))); await mkdir(dirname(out), {recursive: true}); await writeFile(out, await p.screenshot({type: 'jpeg', quality: 88}));
  } finally { await p.close(); }
}
/** one picture of the game after it was drawn by hand */
export const snap = async (page, quality = 88) => { await page.evaluate(() => window.__game.picture.renderer.backend.device.queue.onSubmittedWorkDone()); await page.waitForTimeout(35); return page.screenshot({type: 'jpeg', quality}); };
