// The downloaded public records, opened for the bake. World frame of the game: x east, z south, meters (see geo.mjs).
//   height(x, z)      ground from the 1 m survey where there is one, melting into the 4 m survey at its edges
//   photo(x, z)       color of the aerial photo, [r, g, b] 0 to 255
//   json(name)        a raw file;  many('houses') all files that begin with it, joined
import {readFileSync, readdirSync, existsSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readTiff} from '../reference/tiff.mjs';
import {E0, N0} from './geo.mjs';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), RAW = join(ROOT, 'data/raw'), names = readdirSync(RAW);
export const json = n => JSON.parse(readFileSync(join(RAW, n), 'utf8'));
export const many = p => names.filter(n => n.startsWith(p + '-') && /json$/.test(n)).sort().flatMap(n => { const j = json(n); return j.features ?? j.elements ?? j; });

/* ---- heights ---- */
const M1 = new Map(), F4 = [];
for (const n of names) { const m = n.match(/^ground-(1|4)m-(\d+)_(\d+)(?:_(\d+)_(\d+))?\.tif$/); if (!m) continue; const t = readTiff(readFileSync(join(RAW, n)));
  if (m[1] === '1') M1.set((+m[2] / 256 | 0) + ',' + Math.round(+m[3] / 256), {x0: +m[2], y0: +m[3], ...t}); else F4.push({x0: +m[2], y0: +m[3], x1: +m[4], y1: +m[5], ...t}); }
export const tiles1 = [...M1.values()].map(t => [t.x0 - E0, N0 - t.y0 - 256, t.x0 - E0 + 256, N0 - t.y0]);
const cell = (e, n) => M1.get(Math.floor(e / 256) + ',' + Math.floor(n / 256));
// the lower left corners are multiples of 256 in both directions
const p1 = (c, r, e, n) => { const t = cell(e, n); return t ? t.data[(t.height - 1 - (Math.floor(n) - t.y0)) * t.width + (Math.floor(e) - t.x0)] : NaN; };
export function h1(x, z) {   // cells are 1 m, their value belongs to the middle
  const e = x + E0 - .5, n = N0 - z - .5, i = Math.floor(e), j = Math.floor(n), u = e - i, v = n - j, q = (a, b) => p1(0, 0, a + .5, b + .5);
  const a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), d = q(i + 1, j + 1); return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
const grid4 = (e, n) => { for (const t of F4) if (e >= t.x0 && e < t.x1 && n >= t.y0 && n < t.y1) { const s = (t.x1 - t.x0) / t.width, r = Math.min(t.height - 1, Math.floor((t.y1 - n) / ((t.y1 - t.y0) / t.height))), c = Math.min(t.width - 1, Math.floor((e - t.x0) / s)); return t.data[r * t.width + c]; } return NaN; };
export function h4(x, z) { const e = x + E0, n = N0 - z, s = 4, i = Math.floor(e / s - .5), j = Math.floor(n / s - .5), u = e / s - .5 - i, v = n / s - .5 - j, q = (a, b) => grid4((a + .5) * s, (b + .5) * s); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }
// 1 where the 1 m survey is far from its own edge, 0 at the edge
const depth1 = (x, z) => { const e = x + E0, n = N0 - z; let d = 1; if (!cell(e, n)) return 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const r of [12, 25, 38, 50]) if (!cell(e + a * r, n + b * r)) { d = Math.min(d, (r - 12) / 50); break; } return d; };
export function height(x, z) { const w = depth1(x, z), f = w < 1 ? h4(x, z) : 0; if (!w) return f; const o = h1(x, z); return Number.isFinite(o) ? w < 1 && Number.isFinite(f) ? f + (o - f) * w : o : f; }

/* ---- the aerial photo, through macOS's own sips ---- */
const shots = names.filter(n => /^aerial-/.test(n)).map(n => {
  const [x0, y0, x1, y1] = n.match(/\d+/g).map(Number), dir = join(ROOT, 'node_modules/.sunset-photo'), out = join(dir, n.replace('.jpg', '.bmp')); if (!existsSync(out)) { mkdirSync(dir, {recursive: true}); execFileSync('sips', ['-s', 'format', 'bmp', join(RAW, n), '--out', out], {stdio: 'ignore'}); }
  const b = readFileSync(out), off = b.readUInt32LE(10), w = b.readInt32LE(18), h = b.readInt32LE(22), bpp = b.readUInt16LE(28) / 8; return {x0, y0, x1, y1, b, off, w, h: Math.abs(h), up: h > 0, bpp, row: Math.ceil(w * bpp / 4) * 4};
});
export const photoInfo = shots.map(s => [s.w, s.h, s.bpp, s.up]);
export function photo(x, z) { const e = x + E0, n = N0 - z; for (const s of shots) if (e >= s.x0 && e < s.x1 && n > s.y0 && n <= s.y1) { const c = Math.floor((e - s.x0) / (s.x1 - s.x0) * s.w), r = Math.min(s.h - 1, Math.floor((s.y1 - n) / (s.y1 - s.y0) * s.h)), k = s.off + (s.up ? s.h - 1 - r : r) * s.row + c * s.bpp; return [s.b[k + 2], s.b[k + 1], s.b[k]]; } return null; }
