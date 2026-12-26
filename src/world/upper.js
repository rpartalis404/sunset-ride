// THE UPPER CITY as plain records in world meters: the houses beside the hill, the streets that meet the ride, driveways. It also tells the hill's ground where a curb opens and where nothing wild grows.
// No three.js: rules, worker, page and Node share it.   const upper = readUpper(U, hill)     U = unpacked upper.bin (tools/bake-upper.mjs), hill = region.js
import {rnd, clamp01, ss, lerp, westOf, northOf} from '../shared/frame.js';
export const HIGH = 2.55;   // from the street to the upper floor
/** the one border between the hill's ground and the street's: south of Kirkham's sidewalk at 16th Avenue the hill owns everything within `m` meters of the ride */
export const hillOwns = (hill, a, d, x, z, m = 74) => { if (a <= -1718 || d <= -150) return true; if (a > -1530 || d > -12.8) return false; const e = hill.near(x, z); return Math.abs(e[1]) < m && e[0] < 2776; };
export function readUpper(U, hill) {
  const {way, n, T} = hill, half = hill.half, P0 = {};
  /* ---- the side streets: a smooth middle line with its heights, found again through a grid of 8 m ---- */
  const soft = (A, k) => { while (k--) A = A.map((v, i) => i && i < A.length - 1 ? (A[i - 1] + 2 * v + A[i + 1]) / 4 : v); return A; }, C = 8, bw = Math.ceil(T.nx * T.step / C), bh = Math.ceil(T.nz * T.step / C), bins = new Map();
  const roads = U.roads.map((q, id) => { let x = [], z = []; for (let i = 0; i < q.p.length; i += 2) { x.push(q.p[i]); z.push(q.p[i + 1]); } x = soft(x, 3); z = soft(z, 3); const s = [0]; for (let i = 1; i < x.length; i++) s.push(s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]));
    const d = x.map((v, i) => Math.abs(hill.near(v, z[i])[1])), y = soft(x.map((v, i) => hill.ground(v, z[i])), 4).map((v, i) => lerp(hill.ground(x[i], z[i]), v, ss(7, 16, d[i])));
    for (let i = 0; i < x.length - 1; i++) { const u = Math.floor((x[i] + x[i + 1]) / 2 / C - T.x0 / C), v = Math.floor((z[i] + z[i + 1]) / 2 / C - T.z0 / C); for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const k = (v + b) * bw + u + a; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(id, i); } }
    return {name: q.name, half: q.half, n: x.length, x, z, y, s, d}; });
  const got = {e: 99, road: null, i: 0, u: 0, y: 0, d: 0};
  /** the side street nearest to a place: e = meters beyond its curb (minus: on the street), y = its height there. e = 99: none near */
  const sideAt = (x, z) => { got.e = 99; got.road = null; const l = bins.get(Math.floor((z - T.z0) / C) * bw + Math.floor((x - T.x0) / C)); if (!l) return got;
    for (let k = 0; k < l.length; k += 2) { const r = roads[l[k]], i = l[k + 1], ax = r.x[i], az = r.z[i], dx = r.x[i + 1] - ax, dz = r.z[i + 1] - az, q = dx * dx + dz * dz || 1; let u = ((x - ax) * dx + (z - az) * dz) / q; if (u < 0) { if (!i && u < -.4) continue; u = 0; } else if (u > 1) { if (i === r.n - 2 && u > 1.4) continue; u = 1; } const ex = x - ax - u * dx, ez = z - az - u * dz, e = Math.hypot(ex, ez) - r.half; if (e < got.e) { got.e = e; got.road = r; got.i = i; got.u = u; got.y = lerp(r.y[i], r.y[i + 1], u); got.d = (ez * dx - ex * dz) < 0 ? -(e + r.half) : e + r.half; } }
    return got; };
  /* ---- where the curb of the ridden road is open, for every meter and both sides ---- */
  const open = {'-1': new Float32Array(n + 2), 1: new Float32Array(n + 2)}, dip = {'-1': new Float32Array(n + 2), 1: new Float32Array(n + 2)};
  for (let s = 0; s < n; s++) for (const w of [-1, 1]) { way.point(s, w * (half(s) + 1.1), P0); open[w][s] = ss(1.7, .1, sideAt(P0.x, P0.z).e); }
  const read = (A, s) => { const i = s < 0 ? 0 : s > n ? n : Math.floor(s); return lerp(A[i], A[i + 1], clamp01(s - i)); };
  /* ---- the houses ---- */
  const B = U.b, F = U.from, lots = [], drives = []; let bi = 0, moved = 0;
  for (let q = 0; q < U.count; q++) {
    const m = B[bi], h = B[bi + 1] / 100, yr = B[bi + 2], floors = B[bi + 3], t = B[bi + 4], color = B[bi + 5] < 0 ? null : [B[bi + 5], B[bi + 6], B[bi + 7]]; bi += 8; const P = [], ox = F[q * 2] / 100, oz = F[q * 2 + 1] / 100; let cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < m; k++, bi += 2) { const x = ox + B[bi] / 100, z = oz + B[bi + 1] / 100; P.push([x, z]); cx += x / m; cz += z / m; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    // no house stands on the stairs or on the sidewalk: where the map and the rounded line disagree, it moves aside
    for (let k = 0; k < 4; k++) { const w = hill.near(cx, cz)[1] < 0 ? -1 : 1; let most = 0, at = 0; for (let i = 0; i < m; i++) { const A = P[i], E = P[(i + 1) % m], l = Math.max(1, Math.ceil(Math.hypot(E[0] - A[0], E[1] - A[1]) / .8)); for (let j = 0; j < l; j++) { const e = hill.near(lerp(A[0], E[0], j / l), lerp(A[1], E[1], j / l)), hw = half(e[0]), miss = hw + (hw < 3 ? .8 : 2.15) - w * e[1]; if (miss > most && Math.abs(e[1]) < 14) { most = miss; at = e[0]; } } } if (most < .02) break; moved++; way.point(at, 0, P0); const dx = Math.cos(P0.th) * w * most, dz = Math.sin(P0.th) * w * most; for (const p of P) { p[0] += dx; p[1] += dz; } cx += dx; cz += dz; x0 += dx; x1 += dx; z0 += dz; z1 += dz; }
    const g = P.map(p => hill.ground(p[0], p[1])).sort((a, b) => a - b), roof = (g[g.length >> 1] + hill.ground(cx, cz)) / 2 + h, c = hill.near(cx, cz), far = Math.min(...P.map(p => { const e = hill.near(p[0], p[1]); return Math.abs(e[1]) - half(e[0]); })), b = {q, P, h, yr, floors, color, cx, cz, x0, x1, z0, z1, low: g[0], roof, s: c[0], d: c[1], far, n: null, units: []}; lots.push(b); if (t === 32767) continue;
    const th = t / 1e4, nx = Math.sin(th), nz = -Math.cos(th), rx = nz, rz = -nx, ext = Math.max(...P.map(p => p[0] * nx + p[1] * nz)), on = P.filter(p => p[0] * nx + p[1] * nz > ext - 2.1).map(p => p[0] * rx + p[1] * rz), lo = Math.min(...on), hi = Math.max(...on), w = hi - lo; if (w < 4) continue;
    // the footprint's own small bays are pressed flat: the front is one line, and the house front is built onto it
    for (const p of P) { const v = p[0] * nx + p[1] * nz; if (v > ext - 2.1) { p[0] += (ext - v) * nx; p[1] += (ext - v) * nz; } } b.n = [nx, nz]; b.r = [rx, rz]; b.ext = ext; const k = w > 13 ? Math.round(w / 8.4) : 1, uw = w / k;
    for (let i = 0; i < k; i++) { const seed = q * 5 + i, u = lo + i * uw, x = ext * nx + u * rx, z = ext * nz + u * rz, mx = x + rx * uw / 2, mz = z + rz * uw / 2, gy = hill.ground(mx + nx * .7, mz + nz * .7) + .03, H = Math.max(3.5, roof - gy), old = yr > 0 && yr < 1951 && H > 4.9, wide = !old && uw > 8.2 && rnd(seed * 11 + 3) < .55, gw = old ? Math.min(2.7, uw * .36) : wide ? 4.7 : 2.7, a = old ? .5 : .45, flip = rnd(seed * 7) < .5, gu = flip ? uw - a - gw / 2 : a + gw / 2, gx = x + rx * gu, gz = z + rz * gu, e = hill.near(gx, gz), s = e[0], d = e[1], side = d < 0 ? -1 : 1; way.point(s, 0, P0);
      const to = -(Math.cos(P0.th) * nx + Math.sin(P0.th) * nz) * side, mine = to > .72 && Math.abs(d) < half(s) + 19 && s < n - 30; if (mine) drives.push({s, side, half: gw / 2 + .25}); b.units.push({seed, x, z, w: uw, gy, H, old, wide, gw, gu, flip, mine, s, d, side, fore: Math.abs(d) - half(s)}); }
  }
  for (const g of drives) for (let s = Math.max(0, Math.floor(g.s - g.half - 2)); s <= Math.min(n, g.s + g.half + 2); s++) dip[g.side][s] = Math.max(dip[g.side][s], ss(g.half + 1.1, g.half - .1, Math.abs(s - g.s)));
  /* ---- a map of 2 m squares: 1 street and its sidewalk, 2 house, 3 front garden ---- */
  const M = 2, mw = Math.ceil(T.nx * T.step / M), mh = Math.ceil(T.nz * T.step / M), mask = new Uint8Array(mw * mh), put = (x, z, v) => { const i = Math.floor((x - T.x0) / M), j = Math.floor((z - T.z0) / M); if (i >= 0 && j >= 0 && i < mw && j < mh) mask[j * mw + i] = Math.max(mask[j * mw + i], v); };
  for (const r of roads) for (let i = 0; i < r.n - 1; i++) { const dx = r.x[i + 1] - r.x[i], dz = r.z[i + 1] - r.z[i], l = Math.hypot(dx, dz) || 1; for (let u = 0; u < l; u += 1) for (let v = -r.half - 2.4; v <= r.half + 2.4; v += 1) put(r.x[i] + dx * u / l - dz * v / l, r.z[i] + dz * u / l + dx * v / l, 1); }
  const inside = (P, x, z) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) o = !o; } return o; };
  for (const b of lots) { for (let x = b.x0 - 1; x <= b.x1 + 1; x += 1) for (let z = b.z0 - 1; z <= b.z1 + 1; z += 1) if (inside(b.P, x, z) || inside(b.P, x + 1, z) || inside(b.P, x - 1, z) || inside(b.P, x, z + 1) || inside(b.P, x, z - 1)) put(x, z, 2); for (const u of b.units) if (u.mine) for (let a = 0; a <= u.w; a += 1) for (let v = 0; v < u.fore; v += 1) put(u.x + b.r[0] * a + b.n[0] * v, u.z + b.r[1] * a + b.n[1] * v, 3); }
  const maskAt = (x, z) => { const i = Math.floor((x - T.x0) / M), j = Math.floor((z - T.z0) / M); return i < 0 || j < 0 || i >= mw || j >= mh ? 0 : mask[j * mw + i]; };
  /* ---- and the ground learns all this: no curb where a street comes in, a low lip at every driveway ---- */
  const rise = hill.rise; hill.rise = (s, d) => { const e = Math.abs(d) - half(s); if (e < -.06) return 0; const w = d < 0 ? -1 : 1; return rise(s, d) * (1 - read(open[w], s)) * (1 - .86 * read(dip[w], s) * ss(1.5, .5, e)); };
  hill.banks = (x, z) => ss(.36, .66, Math.hypot(hill.raw(x + 2, z) - hill.raw(x - 2, z), hill.raw(x, z + 2) - hill.raw(x, z - 2)) / 4);   // how much of a steep bank it is: ivy and ferns hold on there
  hill.wild = (s, d, x, z) => Math.abs(d) > half(s) + (half(s) < 3 ? .75 : 2.7) && !(x !== undefined && (maskAt(x, z) || westOf(x, z) > -1716 && northOf(x, z) > -14.5)) ? 1 : 0; hill.openAt = (s, w) => read(open[w], s); hill.dipAt = (s, w) => read(dip[w], s);
  return {lots, roads, drives, sideAt, maskAt, inside, names: U.names, moved};
}
