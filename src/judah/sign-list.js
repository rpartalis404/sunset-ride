// WHERE EVERY SIGN LIES in the one lettered picture of Judah Street. Plain numbers, no three.js: shops.js and street.js (in the worker) place cards from it, signs.js (on the page) paints it.
// name: [width, height in meters, pixels a meter (180 when left out)]. LIT are signs that shine by themselves: lamps behind glass, neon, the train's destination.
// The names are those of the real shops (real-shops.js, from the table data/shops.json); a shop's board is n:<id>, the letters on its glass g:<id>.
import {SHOPS} from './real-shops.js';
import {MURALS, PLATES, SHINE, signOf, knownOf} from './known.js';
const LIT = {open: [.62, .28, 220], open2: [.62, .28, 220], ocean: [1.9, .27, 300], town: [1.9, .27, 300], ad: [1.1, 1.55, 130], ad2: [1.1, 1.55, 130], when: [.9, .2, 220], bull: [.64, .64, 150], ...SHINE};
const PAINTED = {
  ...MURALS, ...PLATES, mural: [9.4, 2.7, 82],
  // chalk, paper, plates
  board4: [.56, .84, 190], board6: [.56, .84, 190], price1: [.34, .2, 220], price2: [.34, .2, 220], price3: [.34, .2, 220], price4: [.34, .2, 220],
  stop: [.46, .72, 190], surf: [.6, .76, 170], sand: [.6, .6, 170], wave: [.46, .62, 170], paper1: [.4, .3, 200], paper2: [.4, .3, 200], rest: [1.5, .3, 150], rent: [.5, 1.3, 120], nums: [2.56, .16, 200], welcome: [.9, .5, 100], car1: [.52, .17, 220], car2: [.52, .17, 220],
};
for (const q of SHOPS) { const s = signOf(q), k = knownOf(q), glass = k.glass ?? q.glass; if (q.name && s.m) (s.way === 'box' ? LIT : PAINTED)['n:' + q.id] = [s.m[0], s.m[1], s.m[2] ?? 170]; if (glass) PAINTED['g:' + q.id] = [Math.min(2.4, Math.max(1.0, glass.length * .15)), .36, 150]; }
export const WIDE = 2048, GAP = 6;
export const AT = {};   // name -> {x, y, w, h (pixels), m: [meters wide, meters high]}
let x = GAP, y = GAP, row = 0; const put = (list, lit) => { for (const [name, [mw, mh, ppm = 180]] of Object.entries(list).sort((a, b) => b[1][1] * (b[1][2] ?? 180) - a[1][1] * (a[1][2] ?? 180))) { const w = Math.round(mw * ppm), h = Math.round(mh * ppm); if (x + w + GAP > WIDE) { x = GAP; y += row + GAP; row = 0; } AT[name] = {x, y, w, h, m: [mw, mh], lit}; x += w + GAP; row = Math.max(row, h); } x = GAP; y += row + GAP; row = 0; };
AT.glass = {x: GAP, y, w: 120, h: 24, m: [1, 1]}; y += 24 + GAP * 2; export const LIT0 = y - GAP; put(LIT, true); export const LIT1 = y - GAP / 2; y += GAP; put(PAINTED, false);
export const HIGH = Math.ceil(y / 64) * 64;
/** corner places for kit.card(): [u0, v0, u1, v1] of a sign, or of a part of it (0..1 from its upper left corner) */
export const uvOf = (name, x0 = 0, y0 = 0, x1 = 1, y1 = 1) => { const s = AT[name]; if (!s) throw new Error('no sign called ' + name); return [(s.x + s.w * x0) / WIDE, (s.y + s.h * y0) / HIGH, (s.x + s.w * x1) / WIDE, (s.y + s.h * y1) / HIGH]; };
