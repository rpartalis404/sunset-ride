// WHERE PAPER LANTERNS CAN HANG. Runs in the street's worker as soon as every wall stands: it looks for the windows and the house doors beside the ride, so the lanterns fit the houses as they are,
// also after somebody has changed a front. Plain numbers, no three.js. src/judah/street.js calls it last, and the list travels to the page with the street lamps (lamps.hang); lanterns.js reads it.
//   hang(land, lots, placed, kitAt) -> {hooks}      only windows, doors and the ocean front: nothing ever hangs across a road, it would stand in front of the ocean and the sunset
//   hooks, 10 numbers each:   x y z of the nail, nx nz out of the wall, ride meter, house, kind (0 lit window, 1 house door, 2 dark window, 3 Tuesday's), width of the opening, side of the street (9: the ocean front)
import {W, D3, N3, westOf, northOf} from '../shared/frame.js';
import {JUDAH, A43, NINETEENTH} from '../world/land.js';
import {ROW} from '../judah/ocean.js';
const inside = (P, a, d) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [x, y] = P[i], [u, v] = P[j]; if ((y > d) !== (v > d) && a < (u - x) * (d - y) / (v - y) + x) o = !o; } return o; };
export const FRONT = 6300;   // the houses at the ocean front stand in the lists at this meter + how far north they are: nobody rides there on a board, but the bike passes them on the promenade
/** which part of the ride a wall looks at: writes the ride meter, the place along the wall and the side into o, or says no */
function sees(a, d, na, nd, o) {
  const e = d - JUDAH, s = Math.sign(d), q = Math.sign(e), v = a - A43, g = Math.sign(v);
  if (a > NINETEENTH + 12 && a < 1235 && Math.abs(d) > 9 && Math.abs(d) < 19 && nd * s < -.6) { o.s = a + 4389; o.u = a; o.side = s; o.out = -Math.abs(d); return true; }
  if (d > 14 && d < 194 && Math.abs(v) > 8 && Math.abs(v) < 17 && na * g < -.6) { o.s = 5334 + d; o.u = d; o.side = g * 2; o.out = -Math.abs(v); return true; }
  if (a > A43 + 6 && a < 1536 && Math.abs(e) > 10.4 && Math.abs(e) < 19 && nd * q < -.6) { o.s = a + 4596.6; o.u = a; o.side = q * 3; o.out = -Math.abs(e); return true; }
  return false;
}
export const AVES = [-1228.9, -1134.6, -1040.2, -945.7, -850.9, -756.5];   // 20th to 25th Avenue, two streets south of the night market (market.js)
const ONE = 4401;   // Tuesday's only lantern hangs about here
export function hang(land, lots, placed, kitAt) {
  const kits = []; for (let k = Math.floor(NINETEENTH / 126); k <= Math.floor(1520 / 126); k++) { kits.push(kitAt(k * 126 + 60, 0)); if (k >= 7) kits.push(kitAt(k * 126 + 60, JUDAH)); }
  // the houses beside the ride, in squares of 10 m
  const cells = new Map(), key = (a, d) => Math.floor(a / 10) * 1000 + Math.floor(d / 10); for (const b of lots) { if (b.h < 2.2 || b.a1 < NINETEENTH || b.a0 > 1560 || !(b.d1 > -34 && b.d0 < 34 || b.d1 > JUDAH - 34 && b.d0 < JUDAH + 34 || b.a1 > A43 - 32 && b.a0 < A43 + 32 && b.d1 > 0 && b.d0 < JUDAH)) continue; for (let i = Math.floor(b.a0 / 10); i <= Math.floor(b.a1 / 10); i++) for (let j = Math.floor(b.d0 / 10); j <= Math.floor(b.d1 / 10); j++) { const k = i * 1000 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); } }
  const houseAt = (a, d) => { for (const b of cells.get(key(a, d)) ?? []) if (inside(b.P, a, d)) return b.q; return -1; };
  /* ---- every pane of the first upper story that looks at the ride ---- */
  const houses = new Map(), facing = [], o = {s: 0, u: 0, side: 0, out: 0};
  for (const K of kits) for (let i = 0, M = K.m, P = K.p, N = K.n; i < M.length - 3; i++) {
    const m = M[i]; if (m !== 1 && !(m >= 4 && m < 4.4) || M[i + 3] !== m) continue; const k = i * 3; i += 3; if (Math.abs(N[k + 1]) > .2) continue;
    const high = P[k + 10] - P[k + 1], wide = Math.hypot(P[k + 3] - P[k], P[k + 5] - P[k + 2]); if (high < .72 || high > 2.6 || wide < .5 || wide > 4.2) continue;
    const x = (P[k] + P[k + 3]) / 2, z = (P[k + 2] + P[k + 5]) / 2, a = westOf(x, z), d = northOf(x, z), na = N[k] * D3[0] + N[k + 2] * D3[1], nd = N[k] * N3[0] + N[k + 2] * N3[1];
    if (!sees(a, d, na, nd, o)) {
      if (na < -.6) { const e = Math.abs(d) < 34 ? d : d - JUDAH, foot = P[k + 1] - land.ground(a - .5, d); if (Math.abs(e) > 9 && Math.abs(e) < 34 && foot > 2.4 && foot < 5.2 && [2, 5, 9, 14].every(q => houseAt(a - q, d) < 0)) facing.push({x, z, y: P[k + 10], a, d, e: Math.abs(e), s: a + (e === d ? 4389 : 4596.6), wide, dark: m === 1, good: Math.min(wide, 2) - .16 * Math.abs(e) - .4 * Math.abs(foot - 3.2)}); }
      continue; }
    const foot = P[k + 1] - land.ground(a + na * .5, d + nd * .5); if (foot < 2.45 || foot > 5.6) continue; let id = houseAt(a - na * 1.5, d - nd * 1.5); if (id < 0) id = 1e5 + Math.round(o.u / 7.6) * 10 + o.side; else id = id * 10 + o.side;
    if (!houses.has(id)) houses.set(id, []); houses.get(id).push({x, z, y: P[k + 10], nx: N[k], nz: N[k + 2], s: o.s, u: o.u, side: o.side, wide, dark: m === 1, good: -.55 * Math.abs(foot - 3.35) + .5 * Math.min(wide, 2.2) + .9 * (o.out + 14)});
  }
  const H = [], put = (x, y, z, nx, nz, s, id, kind, wide, side) => H.push(x, y, z, nx, nz, s, id, kind, wide, side), first = new Map();
  /* ---- Tuesday's one window: a dark one in the side wall of a corner house, so it looks the rider in the face across the whole crossing: north side, after 33rd Avenue ---- */
  let one = null; for (const w of facing) if (w.dark && w.wide > 1.5 && w.d > 10 && w.d < 18 && Math.abs(w.s - ONE) < 90) { w.worth = Math.abs(w.s - ONE) * .1 + Math.abs(w.d - 12) - Math.min(2, w.wide); if (!one || w.worth < one.worth) one = w; }
  const look = (w, id, kind, side) => put(w.x - D3[0] * .25, w.y - .015, w.z - D3[1] * .25, -D3[0], -D3[1], w.s, id, kind, w.wide, side); if (one) look(one, 7, 3, 7);
  // the other walls that look at whoever comes to a crossing: one or two lanterns each, on the later evenings
  const corner = new Map(); for (const w of facing) { const id = houseAt(w.a + 1.5, w.d) * 10 + 8; if (id < 0) continue; if (!corner.has(id)) corner.set(id, []); corner.get(id).push(w); }
  for (const [id, L] of corner) { L.sort((p, q) => q.good - p.good); const taken = one ? [one] : []; for (const w of L) { if (taken.some(t => Math.hypot(t.a - w.a, t.d - w.d) < 4.4) || taken.length > 2) continue; taken.push(w); look(w, id, w.dark ? 2 : 0, 8); } }
  for (const [id, L] of houses) { L.sort((p, q) => q.good - p.good); const taken = []; for (const w of L) { if (taken.length && (w.good < L[0].good - 1.5 || taken.some(t => Math.abs(t.u - w.u) < 4.4)) || taken.length > 4) continue; taken.push(w); put(w.x + w.nx * .25, w.y - .015, w.z + w.nz * .25, w.nx, w.nz, w.s, id, w.dark ? 2 : 0, w.wide, w.side); } first.set(id, L[0]); }
  /* ---- house doors: every porch has its lamp, and the lamp says where the arch is ---- */
  const lampsOf = new Map(), porch = K => { let L = lampsOf.get(K); if (!L) { L = []; const {p, u} = K.glow; for (let i = 0; i < u.length / 2 - 3; i++) { const k = i * 2; if (u[k] === -1 && u[k + 1] === -1 && u[k + 2] === 1 && u[k + 3] === -1 && u[k + 4] === 1 && u[k + 5] === 1 && u[k + 6] === -1 && u[k + 7] === 1) { const q = i * 3, x = (p[q] + p[q + 6]) / 2, z = (p[q + 2] + p[q + 8]) / 2; L.push([westOf(x, z), northOf(x, z), (p[q + 1] + p[q + 7]) / 2]); i += 3; } } lampsOf.set(K, L); } return L; };
  for (const l of placed) { if (l.shop || !sees(l.m[0], l.m[1], l.n2[0], l.n2[1], o)) continue; const ax = l.ax ? 0 : 1, n = l.n2, nx = n[0] * D3[0] + n[1] * N3[0], nz = n[0] * D3[1] + n[1] * N3[1]; let best = null;
    for (const g of porch(kitAt(l.m[0], l.m[1]))) { const u = g[ax], deep = (l.m[1 - ax] - g[1 - ax]) * n[1 - ax]; if (u < l.lo + .3 || u > l.hi - .3 || deep < 1.1 || deep > 2.6) continue; best = g; }
    if (!best) continue; const u = best[ax], up = best[2] - l.gy, top = up > 3 ? Math.min(5.02, l.roof - .2) : 2.36, a = ax ? l.m[0] : u, d = ax ? u : l.m[1], p = W(a, d, 0), id = l.seed * 10 + o.side, s = o.s + u - (ax ? l.m[1] : l.m[0]); put(p[0] + nx * .13, l.gy + top - .03, p[2] + nz * .13, nx, nz, s, id, 1, 1.2, o.side); }
  /* ---- the ocean front: one to four lanterns a house, on the two upper stories, over the balcony doors and windows that look at the sea: there they stand over the bushes of the bank ---- */
  const sea = ROW.map(() => []); for (const k of [20, 21, 22]) { const {p: P, n: N, m: M} = kitAt(k * 126 + 1, 300); for (let i = 0; i < M.length - 3; i++) {
    const m = M[i]; if (m !== 1 && !(m >= 4 && m < 4.4) || M[i + 3] !== m) continue; const k = i * 3; i += 3; if (N[k] * D3[0] + N[k + 2] * D3[1] < .97) continue; const high = P[k + 10] - P[k + 1], wide = Math.hypot(P[k + 3] - P[k], P[k + 5] - P[k + 2]); if (high < .8 || wide < .55) continue;
    const x = (P[k] + P[k + 3]) / 2, z = (P[k + 2] + P[k + 5]) / 2, a = westOf(x, z), d = northOf(x, z), j = ROW.findIndex(o => d > o.d0 && d < o.d1 && a > o.a - 3 && a < o.a + 2); if (j < 0) continue; const foot = P[k + 10] - land.ground(ROW[j].a + .5, d); if (foot < 1.9 || foot > 9.2) continue; sea[j].push({x, z, d, y: P[k + 10], nx: N[k], nz: N[k + 2], wide, dark: m === 1, top: foot > 6.4, good: Math.min(wide, 2.4) * .5 - .5 * Math.abs(foot - (foot > 6.4 ? 8 : 4.9)) + .3 * (a - ROW[j].a)}); } }
  sea.forEach((L, j) => { L.sort((p, q) => q.good - p.good); const taken = [], long = ROW[j].d1 - ROW[j].d0; for (const up of [false, true, false, true]) { const w = L.find(w => w.top === up && !taken.some(t => Math.abs(t.d - w.d) < (t.top === up ? 3.3 : 1.2))); if (!w || taken.length > 1 && long < 13) continue; taken.push(w); put(w.x + w.nx * .25, w.y - .015, w.z + w.nz * .25, w.nx, w.nz, FRONT + w.d, 90000 + j * 10 + 9, w.dark ? 2 : 0, w.wide, 9); } });
  return {hooks: Float32Array.from(H)};
}
