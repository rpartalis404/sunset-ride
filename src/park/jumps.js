// THE ROLLERS AS ONE SEES THEM. Where a wave of the ground lies and how high it is belongs to the ride (park.sets in src/rules/park.js); nobody has built them. This file gives each crest what the years leave on such a place, the paint of the ground (src/trail/ground.js) the dust where the wheels run:
//   earth: roots of the trees beside it that come up out of the ground, small stones pressed into it; the grass of the meadow runs over its shoulders by itself
//   log: one trunk that fell across the trail long ago and sank in, its bark worn off in the middle, both ends lying in the green
//   hump: the painted speed hump of a park road.      sand: a drift on the Great Highway, it needs nothing
import {PAINT, STONE, rnd, lerp, ss, shade, blend} from './craft.js';
import {bole} from './edges.js';
import {root} from './small.js';
const {sin, cos, PI, abs, min, max, round, floor, sign, tan} = Math, WORN = PAINT + .5, WHITE = [.60, .575, .52];
/** every crest of the ride: [{s, high, how}] */
export const crests = park => park.sets.flatMap(q => Array.from({length: q.n}, (_, k) => ({s: q.s + q.gap * (k + .5), high: q.tall?.[k] ?? .3, how: q.how ?? 'earth'})));
export function makeJumps(way, world, chunks) {
  const {park, roads, woods: {trees}} = world, G = (s, d) => { const [x, z] = way.xz(s, d); return way.ground(x, z); }, P = (s, d, y) => { const [x, z] = way.xz(s, d); return [x, y, z]; }, FLAT = {tilt: () => [0, 1, 0]}, list = crests(park);
  // the trees that stand close enough to send a root across
  const near = []; for (let i = 0; i < trees.count; i++) { if (!trees.size[i] || trees.kind[i] > 8 || trees.kind[i] === 5) continue; const [s, d] = way.near(trees.x[i], trees.z[i]); if (abs(d) < 7.5) near.push([s, d, trees.size[i]]); }
  const earth = (K, s, high, id) => { const h = way.half(s);
    const some = near.filter(([ts, td]) => abs(ts - s) < 4 && abs(td) > h + .2).sort((a, b) => abs(a[0] - s) + abs(a[1]) - abs(b[0] - s) - abs(b[1])).slice(0, 2); some.forEach(([ts, td], j) => { const m = j ? 1 : 2 + floor(rnd(id) * 2); for (let k = 0; k < m; k++) { const r = i => rnd(id * 17 + j * 5 + k * 3 + i), e = sign(td); root(K, way, s + (ts - s) * .45 + (k - (m - 1) / 2) * (.7 + .5 * r(0)), e * min(abs(td) - .25, h + 2.6), -e * h * lerp(-.55, 1.25, r(1)), (r(2) - .5) * 2.2, lerp(.034, .066, r(3)), id + j * 9 + k); } });
    for (let i = 0; i < 12; i++) { const r = k => rnd(id * 23 + i * 5 + k), q = s + (r(0) - .5) * 5.4, d = (i % 2 ? 1 : -1) * h * (.18 + .92 * r(1) ** .7), a = .035 + .065 * r(2) ** 2; if (roads.at(...way.xz(q, d)) < .4) continue; K.d.stone(P(q, d, G(q, d) + .002), [a * (1.1 + .5 * r(3)), .016 + a * .22, a], r(4) * 6.28, id + i, shade(blend([.36, .30, .225], [.27, .25, .22], r(5)), .8 + .4 * r(6)), STONE, {detail: 0, cuts: 3, dark: .8}); } };
  const log = (K, s, id) => { const h = way.half(s), r = k => rnd(id * 13 + k), lean = tan((r(0) - .5) * .34), out = (e, far) => { let d = h + .6; while (d < far && roads.at(...way.xz(s + lean * e * (d + .5), e * (d + .5))) > .4) d += .2; return e * d; }, a = out(-1, h + 2.1 + 1.3 * r(1)), b = out(1, h + 2.4 + 1.5 * r(2)), r0 = .235 + .035 * r(3), y0 = G(s, 0) + .078, slope = (G(s, h + 1.8) - G(s, -h - 1.8)) / (2 * h + 3.6) * .85 + (r(6) < .5 ? -1 : 1) * .045, L = [], R = [], T = [0, .010, ...Array.from({length: 17}, (_, i) => (i + 1) / 18), .990, 1]; for (const t of T) { const d = lerp(a, b, t), q = r0 * lerp(1.12, .84, r(4) < .5 ? t : 1 - t) * (1 + .03 * sin(t * 13 + id)); L.push(P(s + lean * d, d, y0 + slope * d - q)); R.push(q); }
    bole(K, L, R, id, {gum: r(5) < .4, moss: .6, worn: v => { const d = abs(lerp(a, b, v)); return ss(h * 1.12, h * .62, d); }}); };
  const teeth = (K, s, id) => { const w = way.half(s) - .30, n = round(2 * w / .66); for (let k = 0; k < n; k++) { const d = lerp(-w, w, (k + .5) / n), half = w / n * .74; K.net(1, 5, (i, j) => { const t = j / 5, q = s + 2.9 - 2.5 * t, e = d + (i ? -1 : 1) * half * (1 - t * .94); return P(q, e, G(q, e) + .016); }, (i, j) => shade(WHITE, .80 + .26 * rnd(id + k * 3 + j)), WORN, FLAT); } };
  list.forEach(({s, high, how}, k) => { const K = chunks.at(s), id = round(s) + k; if (how === 'hump') teeth(K, s, id); else if (how === 'log') log(K, s, id); else if (how === 'earth') earth(K, s, high, id); });
  return {list, count: list.length};
}
