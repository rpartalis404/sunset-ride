// THE DRAWN BEACH: one net over sand, dunes, the old highway and the seawall, in the street frame. Fine (1 to 2 m) near the rides, coarse beyond 420 m. Only arrays: runs in the worker.
//   shoreSheets(land, shore, park) -> [{p, n, st, kd, ways, ix, center, radius, level}]
//   st = a, d      kd = plants, asphalt, blown sand on it, how deep in a hollow      ways = meters from the middle of the two roadways, of the path, of the seawall (south of Lincoln Way, where no wall is: -99, and down to -100 the more ice plant lies there)
import {W, ss, clamp01, westOf, northOf} from '../shared/frame.js';
import {edge, inner, outer, trail, wall} from './ground.js';
export function shoreSheets(land, shore, park) {
  // humps of blown sand on the bike's line along the old highway
  const from = 5290, S = new Float32Array(260).fill(-1); for (let s = from; s < park.n; s++) { const d = northOf(park.way.x[s], park.way.z[s]); const j = Math.round((d - 180) / 2); if (j >= 0 && j < 260) S[j] = s; } for (let j = 1; j < 260; j++) if (S[j] < 0) S[j] = S[j - 1];
  const drift = (a, d) => { if (d < 212 || d > 612) return 0; const j = Math.round((d - 180) / 2), s = S[j] + ((180 + j * 2) - d) * 1, q = Math.floor(s); if (q < from || q > park.n - 60) return 0; const e = Math.abs(a - westOf(park.way.at(park.way.x, s), park.way.at(park.way.z, s))), h = park.at(park.half, s); return park.bump(s) * ss(h + 1.6, h + .1, e); };
  const G = (a, d) => land.ground(a, d) * (d < 640 ? 1 : 0) + (d < 640 ? 0 : shore.at(a, d)) + drift(a, d), out = [];
  // the rows of the net gather at the cliff that the sea has bitten into the dunes, so that it falls within a hand's breadth and not over two meters
  const pull = (a, d) => { if (d > 606) return a; const [e, b] = shore.eaten(d); if (b < .02) return a; const u = (a - e) / 7; return Math.abs(u) >= 1 ? a : a + (e + 7 * Math.sign(u) * Math.abs(u) ** 2.4 - a) * Math.min(1, b * 3); };
  const sheet = (A, D, level) => { const n = A.length, m = D.length, p = new Float32Array(n * m * 3), N = new Float32Array(n * m * 3), st = new Float32Array(n * m * 2), kd = new Uint8Array(n * m * 4), ways = new Float32Array(n * m * 4), ix = []; let k = 0, lo = 1e9, hi = -1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const d = D[j], e = edge(d), a = Math.max((level ? A[i] : pull(A[i], d)) + (wall(d) - 1640) * Math.max(0, 1 - Math.abs(A[i] - 1640) / 80) * ss(642, 690, d), e - 1), y = G(a, d), [X, Y, Z] = W(a, d, y - (a < e + 2.4 || a < 1561 && d > 639 && d < 643 ? .3 : 0) - (level ? .25 : 0)), r = level ? 3 : .7, ga = (G(a + r, d) - G(a - r, d)) / (2 * r), gd = (G(a, d + r) - G(a, d - r)) / (2 * r), l = Math.hypot(ga, 1, gd);
      p[k * 3] = X; p[k * 3 + 1] = Y; p[k * 3 + 2] = Z; N[k * 3] = (ga * .998173 + gd * .060421) / l; N[k * 3 + 1] = 1 / l; N[k * 3 + 2] = (-ga * .060421 + gd * .998173) / l; st[k * 2] = a; st[k * 2 + 1] = d;
      const w = shore.way(a, d), dr = drift(a, d), hollow = clamp01(((G(a + 5, d) + G(a - 5, d) + G(a, d + 5) + G(a, d - 5)) / 4 - y) / 1.2 + .5); kd[k * 4] = shore.veg(a, d) * (1 - w) * 255; kd[k * 4 + 1] = w * 255; kd[k * 4 + 2] = clamp01(dr / .3) * 255; kd[k * 4 + 3] = hollow * 255;
      ways[k * 4] = a - inner(d); ways[k * 4 + 1] = a - outer(d); ways[k * 4 + 2] = a - trail(d); ways[k * 4 + 3] = d > 640 ? a - wall(d) : -99 - shore.cover(a, d); lo = Math.min(lo, Y); hi = Math.max(hi, Y); x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); k++; }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { if (A[i + 1] < edge(D[j]) - 26 && A[i + 1] < edge(D[j + 1]) - 26 || st[((i + 1) * m + j) * 2] <= edge(D[j]) - .99 && st[((i + 1) * m + j + 1) * 2] <= edge(D[j + 1]) - .99) continue; const v = i * m + j; if (p[v * 3 + 1] < -2.4) continue; ix.push(v, v + 1, v + m, v + 1, v + m + 1, v + m); }
    if (ix.length) out.push({p, n: N, st, kd, ways, ix: n * m < 65536 ? Uint16Array.from(ix) : Uint32Array.from(ix), center: [(x0 + x1) / 2, (lo + hi) / 2, (z0 + z1) / 2], radius: Math.hypot(x1 - x0, hi - lo, z1 - z0) / 2 + 1, level}); };
  const run = (a, b, s) => Array.from({length: Math.round((b - a) / s) + 1}, (_, i) => a + i * s), AT = [1539, 1650, 1740, 1880];
  for (let d = -428; d < 1532; d += 140) for (let q = 0; q < 3; q++) { const fine = d > 60 && d < 270 && q < 2 ? 1 : 2, A = run(AT[q], AT[q + 1], fine), C = run(AT[q], AT[q + 1], q === 2 ? 14 : 9); if (d > 560 && q === 0) for (const L of [A, C]) { for (const o of [-4.55, -.12, .12]) L.push(1640 + o); L.sort((x, y) => x - y); }
    // beside the park the rows follow the seawall, and it gets its own, so that its edge is not cut into steps
    sheet(A, run(d, d + 140, fine), 0); sheet(C, run(d, d + 140, 10), 1); }
  return out;
}
