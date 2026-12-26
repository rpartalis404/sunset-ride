// The beach and the dunes from the Dutch Windmill to a little south of Kirkham, in the street frame (a west, d north), every 2 m.
//   -> public/bake/shore.bin: H heights in cm above -5 m, V share of plants 0..255 (from the aerial photo), E the still waterline (a) every 8 m of d
import {height, photo} from './raw.mjs';
import {writePack} from './pack.mjs';
import {W} from '../src/shared/frame.js';
const S = 2, a0 = 1524, d0 = -436, na = 231, nd = 991, LOW = -5, SEA = .9, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const at = (a, d) => { const [x, , z] = W(a, d, 0); return height(x, z); }, raw = new Float32Array(na * nd), veg = new Float32Array(na * nd);
for (let i = 0; i < na; i++) for (let j = 0; j < nd; j++) { const a = a0 + i * S, d = d0 + j * S; let t = 0, w = 0; for (const [p, q, k] of [[0, 0, 2], [.9, 0, 1], [-.9, 0, 1], [0, .9, 1], [0, -.9, 1]]) { const h = at(a + p, d + q); if (Number.isFinite(h) && h > -20) { t += h * k; w += k; } } raw[i * nd + j] = w ? t / w : 0; }
const blur = (A, r) => { const o = new Float32Array(A.length); for (let i = 0; i < na; i++) for (let j = 0; j < nd; j++) { let t = 0, w = 0; for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const u = i + b, v = j + c; if (u < 0 || v < 0 || u >= na || v >= nd) continue; const k = Math.exp(-(b * b + c * c) / (r * r)); t += A[u * nd + v] * k; w += k; } o[i * nd + j] = t / w; } return o; };
const H1 = blur(raw, 1), H3 = blur(raw, 4);
// where the smooth beach crosses 1.3 m: the survey's own low sand and water below are replaced by one clean slope that waves can run up
let E = Float32Array.from({length: nd}, (_, j) => { let i = na - 1; while (i > 20 && H3[i * nd + j] < 1.3) i--; return a0 + i * S; }); for (let k = 0; k < 4; k++) E = E.map((_, j) => { let t = 0, w = 0; for (let q = -22; q <= 22; q++) if (E[j + q] !== undefined) { t += E[j + q]; w++; } return t / w; });
const beach = o => o < 0 ? 1.3 - o / 24 : o < 60 ? 1.3 - o / 26 : 1.3 - 60 / 26 - (o - 60) / 46, H = new Uint16Array(na * nd);
for (let i = 0; i < na; i++) for (let j = 0; j < nd; j++) { const a = a0 + i * S, k = i * nd + j, s = beach(a - E[j]), f = ss(2.9, 1.3, H3[k]) * ss(E[j] - 60, E[j] - 25, a), soft = ss(9.5, 5.5, H3[k]) * ss(E[j] - 130, E[j] - 95, a), g = H1[k] * (1 - soft) + H3[k] * soft, h = a > E[j] + 8 ? s : g * (1 - f) + s * f; H[k] = Math.round((clamp(h, LOW + .01, 60) - LOW) / .01); }
for (let i = 0; i < na; i++) for (let j = 0; j < nd; j++) { const a = a0 + i * S, d = d0 + j * S; let t = 0, n = 0; for (const [p, q] of [[0, 0], [.8, .5], [-.8, -.5], [.5, -.8], [-.5, .8]]) { const [x, , z] = W(a + p, d + q, 0), c = photo(x, z); if (!c) continue; const l = (c[0] + c[1] + c[2]) / 3, warm = c[0] - c[2]; t += ss(172, 140, l) * ss(-14, 2, warm) + ss(6, 26, c[1] - Math.max(c[0], c[2]) + 4) * .6; n++; } veg[i * nd + j] = n ? Math.min(1, t / n) : 0; }
for (let i = 0; i < na; i++) for (let j = 0; j < nd; j++) veg[i * nd + j] *= ss(E[j] - 42, E[j] - 60, a0 + i * S); const V3 = blur(veg, 1), V = Uint8Array.from(V3, v => Math.round(clamp(v, 0, 1) * 255));
const e = Float32Array.from({length: Math.ceil(nd / 4)}, (_, j) => E[Math.min(nd - 1, j * 4)] + (1.3 - SEA) * 26);
writePack('shore.bin', {a0, d0, step: S, na, nd, low: LOW, unit: .01, sea: SEA, estep: 8, H, V, E: e}, {H: 1, V: 1});
console.log('waterline', [0, 27, 54, 78, 104, 150, 200, 247].map(j => `d ${d0 + j * 8}: ${e[Math.min(e.length - 1, j)].toFixed(0)}`).join(', '));
