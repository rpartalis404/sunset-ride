// A move as a strip of pictures:  node tools/strips.mjs [--view side|game] [--n 12] [--every 4] [--out name] plain step kickflip grab turn stumble slide curb land ...
// Several frames within one tick of the browser only show the first of them: all but the last are ridden without drawing.
// The moves of the bike (tailwhip, bars, fly, layWhip, wheelie, slideR ...) come out of src/rider/cases.mjs and are filmed in the park.
// --one name: all moves on one sheet, one row each (--cols 12 is a good width for that). --near 2.4: only the rider and 2.4 m around them, cut out of the picture of the game camera
import {join} from 'node:path';
import {withGame, ROOT} from './game-page.mjs';
import {sheet, snap} from './sheet.mjs';
import {CASES as MOVES, HELP, WHO} from '../src/rider/cases.mjs';
// --black or --sketch: six moments of each move (every skater, bike and, with --surf, surf move) from the side and from the game camera, flat black on white or in simple color. Needs no browser; more options in src/rider/sheets.mjs
// --seat drink smoke snack: the breaks on the log, also without a browser (src/rider/sheets-seat.mjs)
// --walk street|hill|sea: the way on foot to the log (or, with sea, over the sand): above through the camera of the ending, below from the side. --at t,t,t: seconds since the first step; --from wade: starting on the sand, into the water; --hold more: with that key held; --cam x,y,z,x,y,z,lens;…: other sides
// --who girl: the other rider, with every option here
// --rest street|hill|sea drink smoke snack: the same at the real log, above through the camera of the ending, below from close by. --at t,t,t: other moments
if (process.argv.includes('--seat')) { await import('../src/rider/sheets-seat.mjs'); process.exit(0); }
if (process.argv.includes('--black') || process.argv.includes('--sketch')) { await import(process.argv.includes('--surf') ? '../src/rider/sheets-sea.mjs' : '../src/rider/sheets.mjs'); process.exit(0); }
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, resting = opt('rest', '') || opt('walk', ''), afoot = process.argv.includes('--walk'), moments = opt('at', '');
const view = opt('view', 'game'), n = +opt('n', 12), pace = +opt('every', 0), out = opt('out', ''), W = +opt('width', 640), hour = +opt('hour', 4.2), asked = opt('query', ''), cols = +opt('cols', 4), late = +opt('late', 0), one = opt('one', ''), near = +opt('near', 0), marks = args.includes('--marks') && args.splice(args.indexOf('--marks'), 1), show = +opt('show', 480), flat = args.includes('--flat') && args.splice(args.indexOf('--flat'), 1);
// what is pressed when. `at` is where the run-up begins, in ride meters; t is seconds from there, or a function of the ride
const up = r => r.s > 4390.5 && r.s < 4397.2, SHOW = r => r.s > 4393;
export const CASES = {
  plain: {at: 4381, when: r => r.s > 4392, keys: (t, r) => ({sink: r.s > 4391.5 && r.s < 4393.4})},
  step: {at: 4381, when: r => r.s > 4392.5, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2})},
  kickflip: {at: 4381, when: r => r.s > 4395, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2 || r.air && r.airT > .14 && r.airT < .22})},
  grab: {at: 4381, when: r => r.s > 4395, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2 || r.air && r.airT > .14 && r.airLeft > .22})},
  turn: {at: 4381, when: r => r.s > 4395, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2, lean: r.air && r.airT < .5 ? 1 : 0})},
  back: {at: 4381, when: r => r.s > 4405, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2, lean: r.air && r.airT < .5 ? 1 : r.s > 4408 && r.s < 4416 ? -1 : 0})},
  slide: {at: 4618, when: r => r.s > 4635.5, keys: (t, r) => ({sink: r.s > 4629 && r.s < 4637.5, lean: 0})},
  curb: {at: 4434, when: r => r.s > 4451, keys: (t, r) => ({sink: r.s > 4445 && r.s < 4453, lean: 0})},
  carve: {at: 4500, when: r => r.t > .2, keys: t => ({lean: t < .3 ? 0 : t < 1.2 ? -1 : t < 2.2 ? 1 : 0})},
  stumble: {at: 4500, when: r => r.mode === 'stumble', keys: (t, r) => ({}), prep: g => { const b = g.ride.bump; g.ride.did2 = 0; g.ride.bump = function (n, dir) { if (this.s > 4516 && !this.did2) { this.did2 = 1; Object.assign(this, {mode: 'stumble', stopT: 0, air: false, held: 0, aside: this.d - 1, goal: null, style: -1}); this.did.push('stumble'); this.tell('stumble', {side: 1}); } }; }},
  roll: {at: 4500, when: r => r.t > .2, keys: () => ({})}, sit: {at: 4500, when: r => r.t > 1.4, keys: t => ({less: t < 4})}, push: {at: 5246, v: 4, when: r => r.t > .55, keys: () => ({})},
  // fast: what the ride adds when there is air and pace for it
  tre: {at: 4381, v: 11, when: r => r.air && r.airT > .05, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2 || r.air && r.airT > .10 && r.airT < .17})},
  shove: {at: 4381, v: 13, when: r => r.air && r.airT > .05, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2 || r.air && (r.airT > .06 && r.airT < .12 || r.airT > .3 && r.airT < .36)})},
  method: {at: 4381, v: 11, when: r => r.air && r.airT > .05, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2 || r.air && r.airT > .06 && r.airLeft > .16})},
  driftR: {at: 4500, v: 13, when: r => r.t > .4, keys: t => ({lean: t > .3 && t < 1.5 ? 1 : 0})}, driftL: {at: 4500, v: 13, when: r => r.t > .4, keys: t => ({lean: t > .3 && t < 1.5 ? -1 : 0})},
  snake: {at: 4490, v: 13, when: r => r.t > .5, keys: t => ({lean: t < .3 ? 0 : t < 1.35 ? 1 : t < 2.5 ? -1 : 0})}, corner: {at: 862, v: 11, when: r => r.s > 878, keys: () => ({})}, cornerL: {at: 5505, v: 11, when: r => r.s > 5530, keys: () => ({})},
  manual: {at: 4500, v: 10, when: r => r.air && r.airT > .3, keys: (t, r) => ({sink: r.s > 4508 && r.s < 4512.5 || r.air && r.airT > .10 && r.airT < .16})}, tuck: {at: 4300, v: 15, when: r => r.tuck > .02, keys: () => ({})},
  chain: {at: 4381, v: 12, when: r => r.s > 4392, keys: (t, r) => ({sink: r.s > 4390.5 && r.s < 4397.2 || r.air && r.airT > .10 && r.airT < .17, lean: r.s > 4400 && !r.air && r.landT < 9 ? 1 : 0})},
  fifty: {at: 1043, v: 10, when: r => r.air && r.airT > .35, keys: (t, r) => ({sink: r.s > 1052 && r.s < 1064}), prep: g => { g.ride.kindOf = 'fifty'; }},
};
const names = args.length ? args : ['plain', 'step'], PLACE = {bike: 'park', surf: 'sea'};
const find = n => CASES[n] ?? {...MOVES[n], place: PLACE[MOVES[n].kit] ?? 'street'}, first = resting ? '' : find(names[0]).place, query = asked || (first ? 'manual&place=' + first : 'manual&loop=4381,4712');
const all = [], shoot = async (page, clip) => { await page.evaluate(() => window.__game.picture.renderer.backend.device.queue.onSubmittedWorkDone()); await page.waitForTimeout(35); return page.screenshot({type: 'jpeg', quality: 90, clip}); };
if (afoot) {
  await withGame({query: 'manual&place=' + resting, width: 1280, height: 800, dpr: 1.5}, async page => { await page.evaluate(who => window.__game.wear(who), WHO);
    const cams = opt('cam', '-3.5,1.15,.55,0,.84,.05,36').split(';').map(c => c.split(',').map(Number)), far = [], close = cams.map(() => []), start = opt('from', ''), hold = opt('hold', '');
    await page.evaluate(async ([start, hold]) => { const g = window.__game; if (start) g.set({place: 'sea', at: 0, fog: 0}); else g.toLog(); if (hold) g.state.driver = () => ({lean: 0, more: false, less: false, sink: false, trick: -1, [hold]: true}); g.state.blind = true; const b = Object.values(g.places).find(q => q.body.group.visible).body; window.__restBody = b; let n = 0; while (n++ < 60 * 45 && !(start ? /^walk$/ : /^(off|walk)$/).test(b.name)) g.frame(1 / 60); window.__footT = 0; g.state.blind = false; g.frame(1e-5); await new Promise(r => setTimeout(r, 500)); }, [start, hold]);
    for (const t of (moments || '.1,.5,.9,1.3,1.7,2.1,2.5,2.9,3.3,3.7,4.1,4.5').split(',').map(Number)) {
      const told = await page.evaluate(t => { const g = window.__game, b = window.__restBody; g.state.blind = true; g.state.cam = null; let n = 0; while (n++ < 2400 && window.__footT < t - 1 / 60) { g.frame(1 / 60); window.__footT += 1 / 60; } g.state.blind = false; g.frame(1 / 60); window.__footT += 1 / 60; return `${b.name} ${window.__footT.toFixed(2)}`; }, t);
      far.push({jpg: await shoot(page, {x: 290, y: 60, width: 700, height: 700}), label: told}); for (let k = 0; k < cams.length; k++) { await page.evaluate(cam => { const g = window.__game, e = window.__restBody.space.elements, at = (x, y, z) => [0, 1, 2].map(i => e[i] * x + e[4 + i] * y + e[8 + i] * z + e[12 + i]); g.state.cam = [...at(cam[0], cam[1], cam[2]), ...at(cam[3], cam[4], cam[5]), cam[6]]; g.state.blind = false; g.frame(1e-5); g.state.cam = null; }, cams[k]); close[k].push({jpg: await shoot(page, {x: 290, y: 60, width: 700, height: 700}), label: ''}); } }
    const file = join(ROOT, 'shots/strips', `walk-${resting}${one ? '-' + one : ''}.jpg`); await sheet(page, [...far, ...close.flat()], file, {cols: far.length, width: +opt('show', 300)}); console.log(file.replace(ROOT + '/', '')); if (page.errors.length) { console.log(page.errors.slice(0, 5)); process.exitCode = 1; } }); process.exit(process.exitCode ?? 0); }
if (resting) {
  const TIMES = {drink: '0.55,1.0,1.9,3.0,4.6,5.95,6.7,7.6', smoke: '0.95,1.75,2.7,3.95,7.5,9.4,13.4,15.4', snack: '0.9,1.7,2.6,3.9,5.5,7.45,9.3,10.4'}, whats = args.length ? args : ['drink', 'smoke', 'snack'];
  await withGame({query: 'manual&place=' + resting, width: 1280, height: 800, dpr: 1.5}, async page => { await page.evaluate(who => window.__game.wear(who), WHO);
    const t0 = Date.now(), said = n => console.log(`${n} ${((Date.now() - t0) / 1000).toFixed(1)} s`), rows = [], cam = opt('cam', '-1.05,1.22,1.25,0,1.02,-.28,40').split(',').map(Number); await page.evaluate(day => { const g = window.__game; g.toLog(); g.state.blind = true; for (let i = 0; i < 60 * 45 && !g.ending.seated; i++) g.frame(1 / 60); }, 0); said('on the log');
    for (const what of whats) { const far = [], close = []; await page.evaluate(what => window.__game.ride && window.__game.settle && (window.__restBody = [window.__game.places].map(p => Object.values(p).find(q => q.body.group.visible).body)[0]).treat(what), what);
      for (const t of (moments || TIMES[what] || '1,3,5,7').split(',').map(Number)) {
        const told = await page.evaluate(([what, t]) => { const g = window.__game, b = window.__restBody; g.state.blind = true; g.state.cam = null; let n = 0; while (n++ < 1500 && !(b.treating && b.treats.what === what && b.treats.t >= t - 1 / 60)) g.frame(1 / 60); g.state.blind = false; g.frame(1 / 60); const q = b.treating; return q ? `${what} ${q.t.toFixed(2)}  ember ${q.ember.toFixed(1)} puff ${q.puff.toFixed(1)} flame ${q.flame.toFixed(1)}` : what; }, [what, t]);
        far.push({jpg: await shoot(page, {x: 290, y: 60, width: 700, height: 700}), label: told}); await page.evaluate(cam => { const g = window.__game, e = window.__restBody.space.elements, at = (x, y, z) => [0, 1, 2].map(i => e[i] * x + e[4 + i] * y + e[8 + i] * z + e[12 + i]); g.state.cam = [...at(cam[0], cam[1], cam[2]), ...at(cam[3], cam[4], cam[5]), cam[6]]; g.state.blind = false; g.frame(1e-5); g.state.cam = null; }, cam); close.push({jpg: await shoot(page, {x: 290, y: 60, width: 700, height: 700}), label: ''}); }
      rows.push(...far, ...close); said(what); }
    const file = join(ROOT, 'shots/strips', `rest-${resting}${one ? '-' + one : ''}.jpg`); await sheet(page, rows, file, {cols: rows.length / whats.length / 2, width: 330}); console.log(file.replace(ROOT + '/', '')); if (page.errors.length) { console.log(page.errors.slice(0, 5)); process.exitCode = 1; } }); process.exit(process.exitCode ?? 0); }
await withGame({query, width: W, height: Math.round(W * 9 / 16), dpr: 1.5}, async page => { await page.evaluate(who => window.__game.wear(who), WHO);
  const t0 = Date.now(), said = n => console.log(`${n} ${((Date.now() - t0) / 1000).toFixed(1)} s`); console.log(`loaded in ${(page.loadedIn / 1000).toFixed(1)} s`);
  await page.evaluate(h => { for (const k in h) window[k] = eval('(' + h[k] + ')'); }, Object.fromEntries(Object.entries(HELP).map(([k, f]) => [k, f.toString()])));
  for (const name of names) {
    const c = find(name), pics = [], every = pace || (c.place ? c.every : 0) || 4; await page.evaluate(([c, hour, view, prep]) => { const g = window.__game; if (c.seek) { g.set({place: c.place, at: 60}); const o = g.ride.c, m = eval('(' + c.seek + ')')(o); c.at = o.there ? o.there(m) : m; } g.set({...(c.place ? {place: c.place} : {}), hour, fog: 0, view: view === 'game' ? null : view, at: c.at, v: c.v ?? 8.5}); if (prep) eval('(' + prep + ')')(g); }, [{at: c.at, v: c.v, place: c.place, seek: c.seek?.toString()}, hour, view, c.prep?.toString()]);
    const cut = () => near ? page.evaluate(m => { const g = window.__game, c = g.picture.camera, m4 = g.body.group.matrix.elements, a = g.picture.camera.position.clone().set(m4[12], m4[13] + .75, m4[14]), h = innerHeight; const d = a.distanceTo(c.position), px = h / 2 / Math.tan(c.fov * Math.PI / 360) / d * m; a.project(c); const x = (a.x + 1) / 2 * innerWidth, y = (1 - a.y) / 2 * h; const w = Math.max(24, Math.round(px)); return {x: Math.max(0, Math.min(innerWidth - w, x - w / 2)), y: Math.max(0, Math.min(h - w, y - w / 2)), width: w, height: Math.min(w, h)}; }, near) : undefined;
    const go = (k, src) => page.evaluate(([k, src]) => { const g = window.__game, f = eval('(' + src + ')'); g.state.driver = r => f(r.t, r) || {}; for (let i = 0; i < k; i++) { g.state.blind = i < k - 1; g.frame(1 / 60); } const held = g.ride.was; g.state.driver = null; return {...g.report(), space: held}; }, [k, src]);
    await page.evaluate(([src, when, late, wait]) => { const g = window.__game, f = eval('(' + src + ')'), w = eval('(' + when + ')'); g.state.driver = r => f(r.t, r) || {}; g.state.blind = true; for (let i = 0; i < wait && !w(g.ride); i++) g.frame(1 / 60); for (let i = 0; i < late * 60; i++) g.frame(1 / 60); g.state.blind = false; g.state.driver = null; }, [c.keys.toString(), c.when.toString(), late, c.wait ?? 600]); for (let i = 0; i < n; i++) { const r = await go(i ? every : 1, c.keys.toString()); pics.push({jpg: near ? await shoot(page, await cut()) : await snap(page), label: marks ? `${i + 1}${r.space ? '&nbsp; <b style="background:#fff;color:#111;border-radius:4px;padding:1px 9px;text-shadow:none">Space held</b>' : ''}` : `${i + 1}  ${r.pose}`}); }
    said(name); if (one) { all.push(...pics); if (name !== names.at(-1)) continue; } const file = join(ROOT, 'shots/strips', `${one || out || name}${view === 'game' ? '' : '-' + view}.jpg`); await sheet(page, one ? all : pics, file, {cols, width: Math.min(W, show)}); console.log(file.replace(ROOT + '/', ''));
  }
  if (page.errors.length) { console.log(page.errors.slice(0, 5)); process.exitCode = 1; }
});
