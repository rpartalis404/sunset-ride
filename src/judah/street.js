// WHAT STANDS ON JUDAH STREET between the rails and the shop doors, and the last step of building the shops. Runs in the street's worker, after the houses and before everything is packed.
import {W, D3, N3, westOf, northOf, lerp, shade, blend, rnd, hex} from '../shared/frame.js';
import {Kit, bx, post, at, frame, lite} from '../shared/kit.js';
import {readLots} from '../street/lots.js';
import {buildHouses} from '../street/houses.js';
import {closeGap} from '../street/yards.js';
import {raise, isWhole} from './shops.js';
import {outside} from './fronts.js';
import {Stage, tidy} from './rooms.js';
import {JU, TRACK, BEND, MID, MAST, polePairs, trackAt} from './where.js';
import {island, shelter, parklet, garden, lot, wallArt, loopEnd, sidewalks, face, UP} from './places.js';
import {oceanFront, isOcean} from './ocean.js';
import {hang} from '../week/hooks.js';
/* ---------- 1. the plain walls that stood where a building of the table goes ---------- */
// a list of numbers laid down once is found again in the big list and cut out. Lots are built one after the other, so each one lies in one piece
function cutOut(K, T) {
  const n = T.p.length; if (!n) return; const P = K.p, a = T.p[0], b = T.p[1], c = T.p[2]; let k = -1;
  for (let i = 0; i + n <= P.length; i += 3) if (P[i] === a && P[i + 1] === b && P[i + 2] === c) { let same = true; for (let q = 3; q < n && same; q += 7) same = P[i + q] === T.p[q]; if (same) { k = i / 3; break; } }
  if (k < 0) return; const v = n / 3, all = P.length / 3; for (const q of ['p', 'n', 'c', 'm', 'u', 'on']) if (K[q]?.length) { const w = K[q].length / all; K[q].splice(k * w, v * w); }
  const I = []; for (const i of K.i) if (i < k) I.push(i); else if (i >= k + v) I.push(i - v); K.i = I;
}
/** the same lots for the light version, which never builds them in the first place */
export const elsewhere = b => isOcean(b) || b.ca >= 940 && isWhole(b);
function clear(land, T, kitAt) {
  if (lite.on) return;
  const all = readLots(T, null); for (const b of all) { if (!isOcean(b) && (b.ca < 940 || !isWhole(b))) continue; const temp = new Kit(); buildHouses(land, [b], () => temp, undefined, all); const K = kitAt(b.ca, b.cd); cutOut(K, temp); cutOut(K.d, temp.d); cutOut(K.halo, temp.halo); cutOut(K.glow, temp.glow); }
}
/* ---------- 2. light that lies on the ground ---------- */
// a light patch has far fewer corners than the ground below it. Next to a curb it takes the higher side, or a corner of the sidewalk would stick out of the light
const over = (land, a, d) => { let y = land.ground(a, d); for (const [x, z] of [[.45, 0], [-.45, 0], [0, .45], [0, -.45]]) y = Math.max(y, land.ground(a + x, d + z)); return y + .022; };
/** a pool of light on the real ground: from the wall outward, half width `hw`, `reach` meters. dim: 0 brightest at the wall, below 0 brightest a step out from it (a sill throws its shadow), 1 nothing.
 * It ends at the edge of the sidewalk, and goes on a little way out on the asphalt, weaker: the curb's face looks away from the lamp and stays dark, or the sidewalk would melt into the road */
export function pool(land, K, F, u, w0, hw, reach, dim = .42) {
  const V = K.glow, n = lite.on ? 3 : 6, at = (x, v) => { const p = F.P(u + x * hw * (1 + .22 * v), 0, w0 + v * reach); return [westOf(p[0], p[2]), northOf(p[0], p[2])]; }, X = i => lerp(-1, 1, i / n);
  const edge = Array.from({length: n + 1}, (_, i) => { let v = 0; while (v < 1 && land.curb(...at(X(i), v)) < -.03) v += .015; return Math.min(1, v); }), free = edge.some(v => v < .05);
  const lay = (m, from, to, weak) => { const base = V.p.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = lerp(from(i), to(i), j / m), [a, d] = at(X(i), v), y = weak < 1 ? land.ground(a, d) + .026 : over(land, a, d); let x = X(i), z = lerp(dim, 1, v); const r = Math.hypot(x, z), k = weak < 1 && r < 1 ? (1 - Math.sqrt(weak) * (1 - r)) / (r || 1) : 1; V.p.push(...W(a, d, y)); V.u.push(x * k, z * k); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i; V.i.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } };
  if (free) return lay(lite.on ? 4 : 7, () => 0, () => 1, 1); lay(lite.on ? 4 : edge.every(v => v === 1) ? 7 : 5, () => 0, i => edge[i], 1); if (edge.some(v => v < .92)) lay(3, i => Math.min(1, edge[i] + .24 / reach), () => 1, .40);
}
/** a round one below a street lamp */
export function round(land, K, a, d, r, dim = .62) {
  const V = K.glow, n = lite.on ? 10 : 18, m = lite.on ? 4 : 7, base = V.p.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, q = j / m, x = a + Math.cos(t) * q * r, z = d + Math.sin(t) * q * r, l = lerp(dim, 1, q); V.p.push(...W(x, z, over(land, x, z))); V.u.push(Math.cos(t) * l, Math.sin(t) * l); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i; V.i.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); }
}
/* ---------- 3. poles, wires, lamps, and the rails of the loop ---------- */
const POLE = hex(0x59625f), BULB = [1.25, .60, .18];
function wiresAndPoles({land, T, placed, course, kitAt, lamps, wires}) {
  const g = (a, d) => land.ground(a, JU + d), tops = polePairs(T, placed, course.walls).map(q => {
    for (const s of [1, -1]) {
      const a = s > 0 ? q.n : q.s, d = s > 0 ? q.nd : -MAST, y = g(a, d), K = kitAt(a, JU + d), F = at(a, JU + d, y), D = K.d; post(K, F, .145, .095, -.5, 8.7, POLE, 2, 8); post(D, F, .20, .185, -.1, .52, shade(POLE, .8), 2, 8); post(D, F, .115, .02, 8.7, 8.86, POLE, 2, 8); post(D, F, .125, .125, 7.2, 7.3, shade(POLE, .7), 2, 8); post(D, F, .13, .13, 6.28, 6.36, shade(POLE, .7), 2, 8);
      if (q.lamp === s) { const S = new Stage(K, F, {cut: -2}), i = -s; S.limb([0, 7.5, 0], [0, 8.22, i * 1.05], .042, .036, POLE, 6); S.limb([0, 8.22, i * 1.05], [0, 8.40, i * 2.35], .036, .030, POLE, 6); bx(K, F, -.13, .13, 8.36, 8.47, Math.min(i * 2.25, i * 2.95), Math.max(i * 2.25, i * 2.95), shade(POLE, 1.1), 2); face(K, F.P(-.10, 8.352, i * 2.3), F.P(.10, 8.352, i * 2.3), F.P(.10, 8.352, i * 2.9), F.P(-.10, 8.352, i * 2.9), [0, -1, 0], BULB, 4); lamps.push({a, d: JU + d + i * 2.6, y: y + 8.33}); round(land, K, a, JU + d + i * 2.9, 5.6, .60); }
    }
    return {...q, y: (g(q.n, q.nd - .1) + g(q.s, -MAST)) / 2};
  });
  const P = (a, d, y) => W(a, JU + d, y), o = {a: 0, d: 0};
  tops.forEach((q, k) => { const m = (q.n + q.s) / 2, y1 = g(m, TRACK), y2 = g(m, -TRACK), yn = g(q.n, q.nd), ys = g(q.s, -MAST); wires.push([P(q.n, q.nd - .07, yn + 7.25), P(lerp(q.n, m, .8), TRACK, y1 + 6.32), P(lerp(q.s, m, .8), -TRACK, y2 + 6.32), P(q.s, .07 - MAST, ys + 7.25)], [P(q.n, q.nd - .07, yn + 6.32), P(m, TRACK, y1 + 5.74), P(m, -TRACK, y2 + 5.74), P(q.s, .07 - MAST, ys + 6.32)]); for (const [t, y] of [[TRACK, y1], [-TRACK, y2]]) wires.push([P(m, t, y + 6.34), P(m, t, y + 5.6)]); q.m = m;
    if (k) { const l = tops[k - 1]; for (const t of [TRACK, -TRACK]) { const L = []; for (let i = 0; i <= 6; i++) { const f = i / 6, a = lerp(l.m, m, f); L.push(P(a, t, lerp(g(l.m, t), g(m, t), f) + 5.6 - .30 * f * (1 - f))); } wires.push(L); } for (const [s, h, sag] of [[1, 7.95, 1.5], [1, 7.75, 1.7], [-1, 7.9, 1.6]]) { const p = s > 0 ? l.n : l.s, r = s > 0 ? q.n : q.s, L = []; for (let i = 0; i <= 8; i++) { const f = i / 8; L.push(P(lerp(p, r, f), s > 0 ? lerp(l.nd, q.nd, f) + .03 : -MAST - .03, lerp(g(p, s * 9.7), g(r, s * 9.7), f) + h - sag * f * (1 - f))); } wires.push(L); } } });
  // the loop at La Playa: rails and wire bend south around the corner
  for (const way of [1, -1]) { const K = kitAt(1512, JU), end = BEND + (way * TRACK - MID) * Math.PI / 2 + 46, L = [], S = hex(0xaeb2b6), dark = hex(0x17161a); let last = null;
    for (let q = BEND - 2.5; q <= end; q += 1.15) { trackAt(way, q, o); const a = o.a, d = o.d; trackAt(way, q + .05, o); const x = o.a - a, z = o.d - d, l = Math.hypot(x, z), nx = -z / l, nz = x / l, now = [-.785, -.72, -.65, .65, .72, .785].map(k => { const A = a + nx * k, B = JU + d + nz * k; return W(A, B, land.ground(A, B) + (Math.abs(k) === .72 ? .019 : .017)); }); if (last) for (const [i, j, c] of [[0, 1, S], [1, 2, dark], [3, 4, dark], [4, 5, S]]) face(K, last[i], now[i], now[j], last[j], UP, c, 2); last = now; L.push(P(a, d, g(a, d) + 5.6)); }
    if (L.length > 1) wires.push(L); }
}
/* ---------- 4. gaps between the houses: garden walls and board fences ---------- */
// [side, from, to, meters from the middle of the road, how far it turns back at each end]
const GAPS = [[1, 1159.6, 1162.0, 11.6, 0, 0], [1, 1264.8, 1268.2, 12.3, 0, 0], [1, 1484.4, 1488.8, 12.3, 0, 0], [-1, 1361.4, 1367.1, 12.5, 0, 0], [-1, 1374.5, 1379.9, 12.5, 0, 0], [-1, 1389.9, 1392.6, 12.5, 0, 0], [-1, 1444.6, 1450.1, 12.7, 0, 0], [-1, 1465.3, 1469.4, 12.7, 0, 0], [-1, 1479.3, 1495.5, 12.6, 0, 0]];
/* ---------- all of it ---------- */
// the light version's kits as the lists of numbers that hang() reads
const plainly = ({b: K}) => K.plain ??= {m: Float32Array.from(K.m.a.subarray(0, K.m.length), v => v / 28), p: K.p.a, n: Float32Array.from(K.n.a.subarray(0, K.n.length), v => v / 127), glow: K.glow, halo: K.halo};
export function judahStreet({land, T, placed, course, kitAt: anyKit, lamps, wires, from = -1e9}) {   // from: nothing east of here is wanted
  const began = new Map(), note = K => { if (!began.has(K)) began.set(K, [K.i.length, K.d.i.length]); return K; }, kitAt = (a, d) => note(anyKit(a, d));   // where this file's own pieces begin in each kit
  clear(land, T, anyKit); outside.length = 0; raise(land, kitAt, note, from);
  for (const q of outside) { const p = q.F.P(q.u, 0, q.w), a = westOf(p[0], p[2]), d = northOf(p[0], p[2]), K = kitAt(a, d); if (q.pool) { const [hw, reach, s] = q.pool; pool(land, K, q.F, q.u, .02, hw, reach + 1.25, lerp(.5, -.16, Math.min(1.2, s))); continue; } const G = frame([p[0], land.ground(a, d), p[2]], q.F.r, q.F.n); q.make(K, G, new Stage(K.d, G, {})); }
  wiresAndPoles({land, T, placed, course, kitAt, lamps, wires}); for (const [s, a0, a1, d, b0, b1] of GAPS) closeGap(kitAt((a0 + a1) / 2, JU + s * d), land, a0, a1, JU + s * d, s, Math.round(a0), b0, b1);
  const all = {land, kitAt, wires, lamps, pool: (K, F, u, w, hw, reach, dim) => pool(land, K, F, u, w, hw, reach, dim), round: (K, a, d, r, dim) => round(land, K, a, JU + d, r, dim)}; island(all); shelter(all); parklet(all); garden(all); lot(all); wallArt(all); loopEnd(all); sidewalks(all); oceanFront(all);
  const low = (x, z) => land.ground(westOf(x, z), northOf(x, z)) + .9; for (const [K, [big, small]] of began) { tidy(K, big, low); tidy(K.d, small, low); }   // no eye on the street is lower than that
  lamps.hang = hang(land, readLots(T, null), placed, lite.on ? (a, d) => plainly(anyKit(a, d)) : anyKit);   // where paper lanterns can hang this week: the list rides to the page with the lamps
}
