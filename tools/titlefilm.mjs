// Films the title and the first seconds of a ride, by scripted keys: node tools/titlefilm.mjs shots/title/x '{"keys":{"1":"KeyD","6":"KeyD","12":"Space"},"at":[0.5,2,3,4,6,12.5,13,14,15,16,18],"day":0,"fog":0}' [--cols 4 --width 470 --size 1280x720]
// A key alone is a tap; "+Space" holds it, "-Space" lets it go.
// "found": ["chalk", "heron"] puts the lights of moments that were found before on the map (with a plain colored picture each).
// The words are drawn too (the whole page is photographed), so this shows what a visitor sees.
import {withGame, ROOT} from './game-page.mjs';
import {sheet} from './sheet.mjs';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, cols = +opt('cols', 4), width = +opt('width', 470), [w, h] = opt('size', '1280x720').split('x').map(Number), out = a.shift(), runs = a.map(s => JSON.parse(s)); mkdirSync(dirname(ROOT + '/' + out), {recursive: true});
await withGame({query: 'manual&title', width: w, height: h}, async page => {
  const L = []; let k = 0; for (const o of runs) {
    await page.evaluate(async o => { const g = window.__game; g.memory.who = o.who ?? 0; if (o.learned) Object.assign(g.memory.learned, o.learned); g.memory.found = o.found ? Object.fromEntries(o.found.map(id => [id, {day: 0}])) : {}; g.openTitle(o.who ?? 0); if (o.found) await new Promise(q => setTimeout(q, 600)); if (o.found) for (const [i, id] of o.found.entries()) { const c = document.createElement('canvas'); c.width = 480; c.height = 320; const x = c.getContext('2d'); x.fillStyle = ['#c86', '#68c', '#8a6'][i % 3]; x.fillRect(0, 0, 480, 320); g.finds.set(id, c.toDataURL('image/jpeg')); } g.set({day: o.day ?? 0, fog: o.fog ?? 0}); g.state.hour = null; g.home.t = -1; }, o);
    let t = 0; const at = [...o.at].sort((x, y) => x - y), keys = Object.entries(o.keys ?? {}).map(([s, c]) => [+s, c]).sort((x, y) => x[0] - y[0]);
    for (const s of at) {
      const info = await page.evaluate(async ({t, s, keys}) => { const g = window.__game, n = Math.round((s - t) * 60); for (let i = 1; i <= n; i++) { const now = t + i / 60; for (const k of keys) if (!k[2] && k[0] <= now + 1e-6 && k[0] > t - 1e-6) { const c = k[1]; k[2] = true; if (c[0] === '-') g.keys.release(c.slice(1)); else if (c[0] === '+') g.keys.press(c.slice(1)); else { g.keys.press(c); g.keys.release(c); } } g.state.blind = i < n - 3; g.frame(1 / 60); if (!g.state.blind) await new Promise(q => requestAnimationFrame(q)); } g.state.blind = false; await new Promise(q => setTimeout(q, 420)); const T = g.title, c = g.picture.camera; return {t: s, on: T.on, going: +T.going.toFixed(2), at: T.leg.kb, u: +T.u.toFixed(2), who: T.name, row: g.start.now, is: JSON.stringify(g.start.is), hour: +g.picture.hour.toFixed(2), cam: c.position.toArray().map(v => +v.toFixed(1)), fov: +c.fov.toFixed(1), s: +g.ride.s.toFixed(1), v: +g.ride.v.toFixed(1), pose: g.body.name, built: globalThis.__built, hint: g.screen.tipEl?.classList.contains('on') ? g.screen.tipEl.textContent : '', place: g.screen.stretchEl?.classList.contains('on') ? g.screen.stretchEl.textContent : ''}; }, {t, s, keys});
      t = s; for (const k of keys) if (k[0] <= s + 1e-6) k[2] = true; console.log(JSON.stringify(info)); L.push({label: `${s} s ${info.who}`, jpg: await page.screenshot({type: 'jpeg', quality: 88})}); k++;
    }
    await page.evaluate(() => window.__game.keys.clear());
  }
  await sheet(page, L, `${ROOT}/${out}.jpg`, {cols, width}); console.log(page.errors.slice(0, 4), page.loadedIn);
});
