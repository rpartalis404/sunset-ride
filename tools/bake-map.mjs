// The painted ground of the far world, 4 m to a pixel -> public/bake/land.jpg
import {writeFileSync, mkdirSync, unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {json, height, photo, ROOT} from './raw.mjs';
import {world} from './geo.mjs';
import {readPack, BAKE} from './pack.mjs';
const t0 = Date.now(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, rnd = i => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const vn = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j), h = (a, b) => rnd(Math.imul(a, 157) + Math.imul(b, 7919) + s * 31); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
const L = readPack('lines.bin');
/* ---- the painted map: 4 m to a pixel. Roads from their center lines, everything else from the photo's light and dark, in the colors of September ---- */
const MX = -2456, MZ = -2888, MW = 1648, MH = 1456, MS = 4, lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, srgb = v => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * clamp(v, 0, 1) ** (1 / 2.4) - .055);
const road = new Float32Array(MW * MH).fill(99), WIDE = {trunk: 10, primary: 9.5, secondary: 8.5, tertiary: 7, residential: 6.1, unclassified: 5, primary_link: 5, secondary_link: 4.5, service: 2.6}, seen = new Set(), paths = new Float32Array(MW * MH).fill(99);
const draw = (A, a, b, r) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) || 1, R = Math.ceil((r + 9) / MS); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, i = Math.floor((x - MX) / MS), j = Math.floor((z - MZ) / MS); for (let q = -R; q <= R; q++) for (let p = -R; p <= R; p++) { const u = i + p, v = j + q; if (u < 0 || v < 0 || u >= MW || v >= MH) continue; const d = Math.hypot(MX + (u + .5) * MS - x, MZ + (v + .5) * MS - z) - r, m = v * MW + u; if (d < A[m]) A[m] = d; } } };
for (const k of [0, 1, 2, 3]) for (const e of json(`osm-ways-${k}.json`).elements) { if (seen.has(e.id) || !e.geometry) continue; seen.add(e.id); const w = WIDE[e.tags?.highway], g = e.geometry.map(p => world(p.lon, p.lat)); if (e.tags?.tunnel) continue; for (let i = 1; i < g.length; i++) if (w) draw(road, g[i - 1], g[i], w); else if (/path|footway|track|pedestrian|cycleway/.test(e.tags?.highway ?? '') && !e.tags?.footway) draw(paths, g[i - 1], g[i], 1.3); }
const row = Math.ceil(MW * 3 / 4) * 4, bmp = Buffer.alloc(54 + row * MH); bmp.write('BM'); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14); bmp.writeInt32LE(MW, 18); bmp.writeInt32LE(MH, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28);
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
// the lakes: dark water, by their shores
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }, lakes = L.lakes.map(w => ({...w, x0: Math.min(...w.shore.map(p => p[0])), x1: Math.max(...w.shore.map(p => p[0])), z0: Math.min(...w.shore.map(p => p[1])), z1: Math.max(...w.shore.map(p => p[1]))}));
const water = (x, z) => { let n = 0; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (lakes.some(w => x + a > w.x0 && x + a < w.x1 && z + b > w.z0 && z + b < w.z1 && inside(w.shore, x + a, z + b) && !w.islands.some(i => inside(i, x + a, z + b)))) n++; return n / 4; };
for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
  const x = MX + (i + .5) * MS, z = MZ + (j + .5) * MS, c = [0, 0, 0]; let m = 0; for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3], [0, 0]]) { const p = photo(x + a, z + b); if (p) { m++; for (let k = 0; k < 3; k++) c[k] += p[k]; } } if (!m) { c[0] = c[1] = c[2] = 120; m = 1; }
  const [r, g, b] = c.map(v => v / m), l = .3 * r + .59 * g + .11 * b, green = g - (r + b) / 2, n1 = vn(x / 38, z / 38, 11), n2 = vn(x / 11, z / 11, 12), h = height(x, z), k = lin(l);
  let q = [k * 1.02, k * .94, k * .82];                                                                       // paved, roofs, yards: the photo's gray, a little warm
  const lawn = ss(8, 20, green) * ss(98, 108, l), wood = ss(108, 90, l) * ss(1, 6, green); q = mix3(q, mix3([.135, .150, .055], [.30, .245, .105], ss(.35, .7, n1 * .7 + n2 * .3)), lawn * .92); q = mix3(q, mix3([.040, .050, .026], [.085, .086, .042], n2), wood * .95);
  const sand = ss(150, 168, l) * ss(7, 1, Math.abs(green)) * ss(-1380, -1460, x); q = mix3(q, [.52, .45, .36], sand * .9); const wet = ss(2.4, .8, h) * ss(-1500, -1600, x); q = mix3(q, [.20, .175, .15], wet);
  const e = road[j * MW + i]; if (e < 9) { q = mix3(q, [.36, .335, .305], ss(5.4, 3.2, e) * .75); q = mix3(q, mix3([.125, .122, .125], [.19, .182, .178], n1), ss(1.2, -1.2, e)); } const w = paths[j * MW + i]; if (w < 3) q = mix3(q, [.34, .27, .18], ss(2.2, 0, w) * .65);
  const wa = water(x, z); if (wa) q = mix3(q, [.030, .038, .034], wa);
  const o = 54 + (MH - 1 - j) * row + i * 3; bmp[o] = srgb(q[2]); bmp[o + 1] = srgb(q[1]); bmp[o + 2] = srgb(q[0]); }
mkdirSync(BAKE, {recursive: true}); const tmp = join(ROOT, 'node_modules/.sunset-map.bmp'); writeFileSync(tmp, bmp); execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '52', tmp, '--out', join(BAKE, 'land.jpg')], {stdio: 'ignore'}); unlinkSync(tmp); console.log('land.jpg', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
