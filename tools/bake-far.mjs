// The far world, drawn whenever something is farther away than its own rich band: land as one coarse mesh, every building as a box with its true roof color, and (tools/bake-map.mjs) a painted map of the ground.
//   -> public/bake/far.bin
import {many, height, photo} from './raw.mjs';
import {world, toAD} from './geo.mjs';
import {writePack, readPack} from './pack.mjs';
import {skate, woods} from './data.mjs';
import {boxOf, nearLine, bandOf} from './plan.mjs';
const t0 = Date.now(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, rnd = i => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const vn = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j), h = (a, b) => rnd(Math.imul(a, 157) + Math.imul(b, 7919) + s * 31); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
const BOX = [-2456, -2888, 4115, 2914];                                                  // where there are records

/* ---- how far a place is from the two lines, on a grid of 16 m ---- */
const L = readPack('lines.bin'), near = {}; near.hill = nearLine(L.skateX, L.skateZ, 0, 2800); near.all = nearLine(L.skateX, L.skateZ, 0, L.skateX.length); near.park = nearLine(L.parkX, L.parkZ, 0, L.parkX.length); const read = (f, x, z) => f(x, z);
export const CORRIDOR = 128;   // meters to each side of the hill and park lines where fine ground is drawn
// 1 where finer ground lies on top: there the coarse land is pressed down so that it never shows through
const covered = (x, z) => { const [a, d] = toAD([x, z]), street = Math.min(ss(-1716, -1700, a), ss(1556, 1540, a), ss(-148, -134, d), ss(309, 295, d)); const beach = Math.min(ss(1542, 1552, a), ss(1880, 1860, a), ss(-428, -414, d), ss(1530, 1516, d)); return Math.max(street, beach, ss(CORRIDOR - 4, CORRIDOR - 20, read(near.hill, x, z)), ss(CORRIDOR - 4, CORRIDOR - 20, read(near.park, x, z))); };

/* ---- land: 1025 x 1025 heights every 8 m. Beyond the records the coast goes on by hand ---- */
const N = 1025, S = 8, X0 = -3300, Z0 = -4100, H = new Float32Array(N * N), pts = l => l.map(p => world(...p));
const north = pts([[-122.5152, 37.7800], [-122.5128, 37.7842], [-122.5060, 37.7882], [-122.4970, 37.7890], [-122.4910, 37.7884], [-122.4850, 37.7905], [-122.4832, 37.7955], [-122.4825, 37.8000], [-122.4790, 37.8070]]);
const shoreN = x => { for (let i = 1; i < north.length; i++) if (x <= north[i][0]) { const [a, b] = [north[i - 1], north[i]], t = clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1); return a[1] + (b[1] - a[1]) * t; } return north.at(-1)[1]; };
const beyond = (x, z) => {   // north: Lincoln Park and the Presidio with their cliffs. South: the lake country and the bluffs. East: the city behind the hills
  const cx = clamp(x, BOX[0], BOX[2]), cz = clamp(z, BOX[1], BOX[3]), e = height(cx, cz), off = Math.hypot(x - cx, z - cz);
  if (z < BOX[1]) { const c = z - shoreN(x), west = x - north[0][0], in1 = Math.min(c, west); return in1 < 0 ? -10 : lerp(Number.isFinite(e) ? Math.max(e, 20) : 40, 62 + 34 * vn(x / 420, z / 420, 5), ss(0, 260, off)) * ss(0, 70, in1); }
  if (z > BOX[3]) { const c = x - lerp(-1380, -900, clamp((z - 2900) / 1600, 0, 1)); return c < 0 ? Math.max(-10, c * .05) : lerp(Math.max(e, 0), 24 + 30 * vn(x / 500, z / 500, 6) + 60 * ss(1500, 4200, x), ss(0, 300, off)) * ss(0, 110, c); }
  if (x < BOX[0]) return -12; return lerp(e, 46 + 20 * vn(x / 400, z / 400, 7), ss(0, 500, off));
};
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X0 + i * S, z = Z0 + j * S, inside = x > BOX[0] && x < BOX[2] && z > BOX[1] && z < BOX[3]; let h = inside ? (height(x, z) * 2 + height(x + 3, z + 1) + height(x - 3, z - 1) + height(x + 1, z - 3) + height(x - 1, z + 3)) / 6 : beyond(x, z); if (!Number.isFinite(h)) h = beyond(x, z); const k = covered(x, z); if (k > 0) { let g = h; const own = read(near.hill, x, z) < CORRIDOR ? skate.hill : read(near.park, x, z) < CORRIDOR && toAD([x, z])[0] < 1545 ? woods : null; if (own) for (const [a, b] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) g = Math.min(g, own.ground(x + a, z + b)); h = lerp(h, g - 1.6, k); } H[j * N + i] = Math.max(-12, h); }
console.log('heights', ((Date.now() - t0) / 1000).toFixed(1) + ' s');

/* ---- as few triangles as the eye allows: a right-angled net (RTIN), finer near the rides and on the skyline ---- */
const allowed = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X0 + i * S, z = Z0 + j * S, h = H[j * N + i], r = Math.min(read(near.all, x, z), read(near.park, x, z)); allowed[j * N + i] = h < -1.5 ? 4 : lerp(.5, 2.1, ss(200, 880, r)) * (h > 150 ? .7 : 1); }
const err = new Float32Array(N * N), T = N - 1, LEVELS = Math.log2(T) * 2; const mid = (a, b) => (a + b) >> 1;
{ // from the smallest triangles up: a point is needed when it, or anything finer that hangs on it, is off by too much
  const tri = []; const total = T * T * 2 - 2, last = total - T * T;
  for (let k = total - 1; k >= 0; k--) { let id = k + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = T; else ax = ay = cy = T; while ((id >>= 1) > 1) { const mx = mid(ax, bx), my = mid(ay, by); if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
    const mx = mid(ax, bx), my = mid(ay, by), m = my * N + mx, e = Math.abs((H[ay * N + ax] + H[by * N + bx]) / 2 - H[m]) / allowed[m]; err[m] = Math.max(err[m], e); if (k < last) { const l = mid(ay, cy) * N + mid(ax, cx), r = mid(by, cy) * N + mid(bx, cx); err[m] = Math.max(err[m], err[l], err[r]); } } }
const id = new Int32Array(N * N).fill(-1), V = [], F = []; const vert = (x, y) => { const k = y * N + x; if (id[k] < 0) { id[k] = V.length; V.push(k); } return id[k]; };
const split = (ax, ay, bx, by, cx, cy) => { const mx = mid(ax, bx), my = mid(ay, by); if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && err[my * N + mx] > 1) { split(cx, cy, ax, ay, mx, my); split(bx, by, cx, cy, mx, my); } else { const [p, q, r] = [[ax, ay], [bx, by], [cx, cy]]; if (Math.max(H[ay * N + ax], H[by * N + bx], H[cy * N + cx]) < -3) return; F.push(vert(...p), vert(...q), vert(...r)); } };
split(0, 0, T, T, T, 0); split(T, T, 0, 0, 0, T); console.log('land', V.length, 'points', F.length / 3, 'triangles', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
// corners in the order in which the triangles meet them, so that differences stay small
const order = new Int32Array(V.length).fill(-1), P = []; let n = 0; const ix = new Uint32Array(F.length); F.forEach((v, i) => { if (order[v] < 0) { order[v] = n++; P.push(V[v]); } ix[i] = order[v]; });
const px = Uint16Array.from(P, k => k % N), pz = Uint16Array.from(P, k => k / N | 0), py = Int16Array.from(P, k => Math.round(H[k] * 50));

/* ---- every building as one box: the direction of its longest walls, the size, the height, the ground, the color of its roof ---- */
const B = []; for (const f of many('buildings')) { const p = f.properties, h = Math.min(+p.hgt_median_m || 0, 70); if (h < 2.5 || p.mblr === 'SF2724003') continue; const parts = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
  for (const poly of parts) { const Q = poly[0].slice(0, -1).map(c => { const [x, z] = world(...c); return [x + 1.7, z + .8]; }); if (Q.length < 3) continue; let c = 0, s = 0, area = 0; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = 4 * Math.atan2(dz, dx); c += l * l * Math.cos(t); s += l * l * Math.sin(t); area += a[0] * b[1] - b[0] * a[1]; }); area = Math.abs(area) / 2; if (area < 14) continue;
    const t = Math.atan2(s, c) / 4, C = Math.cos(t), D = Math.sin(t), u = Q.map(q => q[0] * C + q[1] * D), v = Q.map(q => -q[0] * D + q[1] * C), u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), k = Math.sqrt(Math.min(1, area / ((u1 - u0) * (v1 - v0)))), um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    const x = um * C - vm * D, z = um * D + vm * C, col = [[], [], []]; for (let a = -.6; a <= .61; a += .3) for (let b = -.6; b <= .61; b += .3) { const pu = um + a * (u1 - u0) / 2, pv = vm + b * (v1 - v0) / 2, r = photo(pu * C - pv * D, pu * D + pv * C); if (r) r.forEach((w, i) => col[i].push(w)); } const m = col.map(l => l.sort((a, b) => a - b)[l.length >> 1] ?? 140);
    const [a, d] = toAD([x, z]); B.push({x, z, l: (u1 - u0) * lerp(k, 1, .4), w: (v1 - v0) * lerp(k, 1, .4), t, h, y: Math.min(height(x, z), height(x + 4, z), height(x - 4, z), height(x, z + 4), height(x, z - 4)) - .4, c: m, band: bandOf(a, d, x, z, near.hill)}); } }
// which of its four walls are free (bits: 1 +long, 2 -long, 4 +wide, 8 -wide): only those get windows
{ const G = new Map(), key = (x, z) => Math.floor(x / 24) * 4096 + Math.floor(z / 24); B.forEach(b => { const k = key(b.x, b.z); if (!G.has(k)) G.set(k, []); G.get(k).push(b); }); const hit = (x, z, me) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const b of G.get(key(x + i * 24, z + j * 24)) ?? []) { if (b === me) continue; const C = Math.cos(b.t), D = Math.sin(b.t), u = (x - b.x) * C + (z - b.z) * D, v = -(x - b.x) * D + (z - b.z) * C; if (Math.abs(u) < b.l / 2 && Math.abs(v) < b.w / 2 && b.h + b.y > me.y + me.h * .55) return true; } return false; };
  for (const b of B) { const C = Math.cos(b.t), D = Math.sin(b.t); b.free = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([p, q], k) => { const u = p * (b.l / 2 + 1.6), v = q * (b.w / 2 + 1.6); if (!hit(b.x + u * C - v * D, b.z + u * D + v * C, b)) b.free |= 1 << k; }); } }
// sorted by band, then by tile of 1024 m: a tile is one draw call
const key = b => b.band * 1e6 + Math.floor((b.x + 4096) / 1024) * 100 + Math.floor((b.z + 4096) / 1024); B.sort((a, b) => key(a) - key(b) || a.x - b.x); const tiles = []; B.forEach((b, i) => { const k = key(b); if (tiles.at(-1)?.k !== k) tiles.push({k, from: i, n: 0, band: b.band}); tiles.at(-1).n++; });
const boxes = {bx: Int16Array.from(B, b => Math.round(b.x * 6)), bz: Int16Array.from(B, b => Math.round(b.z * 6)), by: Int16Array.from(B, b => Math.round(b.y * 20)), bs: Uint8Array.from(B.flatMap(b => [clamp(Math.round(b.l * 2), 4, 255), clamp(Math.round(b.w * 2), 4, 255), clamp(Math.round(b.h * 4), 8, 255), Math.round((b.t / Math.PI * 2 + .5) * 255) & 255])), bc: Uint8Array.from(B.flatMap(b => b.c)), bf: Uint8Array.from(B, b => b.free)};
console.log(B.length, 'boxes in', tiles.length, 'tiles;', B.filter(b => b.band === 1).length, 'in the street band,', B.filter(b => b.band === 2).length, 'on the hill', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
writePack('far.bin', {N, S, X0, Z0, unit: .02, tiles: tiles.map(t => [t.from, t.n, t.band]), corridor: CORRIDOR, px, pz, py, ix, ...boxes}, {px: 1, pz: 1, py: 1, ix: 3, bx: 1, bz: 1, by: 1, bc: 3});
