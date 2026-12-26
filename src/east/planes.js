// THE TREES AND BENCHES OF THE PLAZA before the bandshell: planes and elms in straight rows, cut back to their fists every winter, so that in September a dense low ball of leaves sits on every one of them; between the rows long green benches that look at the stage; old iron lamps along the walks.
// All of it stands in the plaza's own meters (stone.js): u along the axis from the bandshell to the monument, v to the right of it.
import {Craft, WOOD, METAL, PAINT, frame, rnd, lerp, shade} from '../park/craft.js';
import {both, put} from '../park/stuff.js';
import {lamp} from '../park/small.js';
import {Plant, nz} from '../world/plants.js';
import {Green, shadeOf} from './grove.js';
import {plaza, AXIS} from './stone.js';
import {onStones, inFountain} from './concourse.js';
const {sin, cos, PI, abs, min, max, hypot, round, floor} = Math;
const PLANE = [[.022, .040, .011], [.078, .112, .031], [.176, .198, .060]], ELM = [[.018, .034, .011], [.062, .094, .028], [.140, .166, .054]], BARKS = [[.250, .215, .165], [.140, .115, .092]];
/** a pollarded tree. elm: taller, darker, more upright */
export function pollard(seed, elm = false) {
  const P = new Plant(seed), r = P.r, G = new Green(elm ? 6.3 : 5.5, seed + 40), kind = elm ? 3 : 2, high = elm ? 2.75 : 2.25, bark = BARKS[elm ? 1 : 0], fists = [];
  const top = P.limb([0, -.35, 0], [(r() - .5) * .05, 1, (r() - .5) * .05], high + .35, .205, .172, [0, 0, 0], 5, kind, .025, .40).at(-1).p, n = elm ? 5 : 6;
  const fist = (p, d) => { P.limb([p[0] - d[0] * .06, p[1] - d[1] * .06, p[2] - d[2] * .06], d, .16, .145, .160, [0, 0, 0], 2, kind, 0); fists.push([p[0] + d[0] * .12, p[1] + d[1] * .12, p[2] + d[2] * .12]); };
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + (r() - .5) * .5, up = (elm ? 1.05 : .50) + .55 * (i % 2), A = P.limb([top[0], top[1] - .30 + .20 * r(), top[2]], [cos(a), up + .25 * r(), sin(a)], (i % 2 ? .75 : 1.0) + .35 * r(), .125, .100, [0, .30, 0], 4, kind, .22), e = A.at(-1);
    for (const q of [-1, 1]) { const b = a + q * (.42 + .26 * r()), B = P.limb(e.p, [cos(b), .55 + up * .5 + .5 * r(), sin(b)], .62 + .50 * r(), .090, .074, [0, .35, 0], 3, kind, .18).at(-1); fist(B.p, nz(...B.d)); } }
  { const A = P.limb(top, [(r() - .5) * .3, 1, (r() - .5) * .3], .75 + .3 * r(), .115, .085, [0, 0, 0], 3, kind, .15).at(-1); fist(A.p, nz(...A.d)); }
  // the same wood once more for the distance, with fewer corners
  for (const {L} of P.limbs) if (L[0].r !== .145) { const Q = L.length > 4 ? [L[0], L[2], L.at(-1)] : [L[0], L.at(-1)]; G.tube(Q.map(q => q.p), Q.map(q => q.r), L[0].r > .15 ? 5 : 3, i => shade(bark, .72 + .22 * i), false, L[0].r < .095 ? 2 : 6); }
  const mid = [0, high + .9, 0], balls = []; fists.forEach((p, k) => { const s = elm ? .62 : .66, c = [p[0] * 1.05, p[1] + (elm ? .52 : .42), p[2] * 1.05], X = [s * (.92 + .2 * r()), s * (elm ? 1.0 : .82) * (.92 + .2 * r()), s * (.92 + .2 * r())]; balls.push([c, X]); G.ball(c, X, elm ? 150 : 150, {l: elm ? .19 : .225, w: elm ? .13 : .185, cols: elm ? ELM : PLANE, up: elm ? .6 : .42, droop: .16, tones: .5, inner: .40, center: null, dry: elm ? .05 : .09, seed: k * 31, few: .125, big: 1.8, glow: .75}); });
  return {P, green: G, shade: shadeOf(6, balls, [[[[0, -.2, 0], top], [.2, .17]]], 8, seed), lift: elm ? 0 : 5}; }
/** a long park bench: iron ends, slats painted green; F looks where the sitter looks, L long */
export function longBench(K, F, L, seed, ground, green = [.040, .105, .058], far = null) {
  const P = F.P, D = K.d, IRON = [.050, .056, .052], h = L / 2, n = max(2, round(L / 1.7)), low = u => { const p = P(u, 0, 0); return ground(p[0], p[2]) - F.o[1]; }, y0 = max(low(-h), low(0), low(h)); for (let i = 0; i <= n; i++) { const u = lerp(-h + .12, h - .12, i / n), y = low(u) - .06; K.box(F, u - .03, u + .03, y, y0 + .42, -.20, -.14, IRON, METAL); K.box(F, u - .03, u + .03, y, y0 + .42, .20, .25, IRON, METAL); K.box(F, u - .025, u + .025, y0 + .385, y0 + .425, -.20, .26, IRON, METAL); K.beam(P(u, y0 + .40, -.17), P(u, y0 + .90, -.33), .05, .05, IRON, METAL); if (i === 0 || i === n) { D.box(F, u - .03, u + .03, y0 + .62, y0 + .655, -.24, .24, IRON, METAL); D.box(F, u - .028, u + .028, y0 + .42, y0 + .63, .18, .22, IRON, METAL); } }
  if (far) { far.box(F, -h, h, y0 + .425, y0 + .458, -.20, .27, green, WOOD); far.beam(P(-h, y0 + .69, -.266), P(h, y0 + .69, -.266), .030, .40, green, WOOD, nz(F.n[0] * -.3, 1, F.n[2] * -.3)); for (const u of [-h + .12, h - .12]) far.box(F, u - .03, u + .03, low(u) - .06, y0 + .42, -.18, .22, IRON, METAL); }
  for (let i = 0; i < 5; i++) { const z = .235 - i * .098; K.box(F, -h, h, y0 + .425, y0 + .458, z - .041, z + .041, shade(green, .84 + .3 * rnd(seed * 9 + i)), WOOD); } for (let i = 0; i < 4; i++) { const y = y0 + .53 + i * .108, z = -.215 - i * .034; K.beam(P(-h, y, z), P(h, y, z), .030, .084, shade(green, .84 + .3 * rnd(seed * 9 + i + 40)), WOOD, nz(F.n[0] * -.3, 1, F.n[2] * -.3)); }
  return y0 + .458; }
/** a bin: a round green barrel of staves with a lid */
export function bin(K, F, c = [.036, .088, .050]) { K.lathe(F, [[.21, -.15], [.21, .05], [.235, .10], [.235, .78], [.27, .80], [.27, .855], [.19, .90], [.13, .905]], 10, (u, v, p) => shade(c, .82 + .34 * rnd(floor(u * 10) * 7 + 3)), PAINT); K.lathe(F, [[.13, .905], [.12, .80], [.001, .80]], 10, [.012, .014, .013], PAINT); for (const y of [.20, .68]) K.d.lathe(F, [[.240, y], [.247, y + .012], [.247, y + .038], [.240, y + .05]], 10, [.050, .056, .052], METAL); }
/** the fountains and the monument, with the walks around them: [u, v, meters that stay free]. The architect's walls and steps stay free too (concourse.js) */
const ROUND = [[50.5, 57.5, 10.5], [0, 0, 15.2], [-48.6, 0, 10.6], [48.5, 0, 10.6], [101.7, 0, 9.5]];
/** where everything stands. way: eastWay(world) */
export function plan(world, way) {
  const {roads, meadow} = world, trees = [], benches = [], lamps = [], free = (u, v, r) => { const [x, z] = plaza(u, v), [s, d] = way.near(x, z); if ([[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => onStones(u + a, v + b)) || inFountain(x, z, r + .6)) return false; return ROUND.every(([a, b, q]) => hypot(u - a, v - b) > q + r - .4) && roads.at(x, z) > r && abs(d) > way.half(s) + 2.5 + r; }, tree = (u, v, elm, k, r = .75) => { if (!free(u, v, r)) return; const [x, z] = plaza(u, v); trees.push({elm, x, z, u, v, y: meadow.ground(x, z) - .04, size: .93 + .15 * rnd(k * 7 + 1), turn: rnd(k * 13 + 2) * 6.283, tint: rnd(k * 5 + 3), seed: 0}); }; let k = 0;
  // on the gravel before the stage: planes, seven and a half meters apart
  for (let i = 0; i < 14; i++) { const u = i < 7 ? -96 + i * 6.4 : -42 + (i - 7) * 6.4; for (const v of [-38.6, -27, -13.6, -6.7, 6.7, 13.6, 20.4, 31.6, 39]) tree(u, v, abs(v) > 30, ++k); }
  // on the lawns beyond the great fountain: elms and planes, a little wider
  for (let i = 0; i < 10; i++) { const u = 12.5 + i * 8.7; for (const v of [-37.5, -27.5, -17.5, -8.6, 8.6, 17.5, 27.5, 37.5]) { k++; if (rnd(k * 17) > .16) tree(u, v, abs(v) > 12, k); } }
  // along both roads, at the upper edge of the bowl
  for (let i = 0; i < 15; i++) for (const v of [-57.5, 57.5]) tree(-84 + i * 12, v, true, ++k, .6);
  // benches in rows, toward the stage
  for (const u of [-92.8, -86.4, -80, -73.6, -67.2, -60.8, -38.8, -32.4, -26]) for (const v of [-38.6, -27, -10.2, 10.2, 17, 31.6, 39]) { const L = 4.6; if ([-L / 2, 0, L / 2].every(e => free(u, v + e, .5))) benches.push({u, v, L, look: AXIS + PI}); }
  // and along the walk that the ride takes, turned to it
  for (const [s0, s1] of [[754, 786], [808, 842], [856, 888]]) for (let s = s0; s + 6 <= s1; s += 11.2) for (const e of [-1, 1]) { const m = s + 2.6 + (e > 0 ? 3.4 : 0), d = e * 5.55, [x, z] = way.xz(m, d); if (roads.at(x, z) < .4 && roads.at(x, z) > -.1 || [-2.4, 2.4].some(e => abs(way.on(m + e, d)[1] - way.on(m, d)[1]) > .17)) continue; benches.push({x, z, L: 5.2, look: way.th(m) - e * PI / 2, s: m, d}); }
  for (const [u, v] of [[-101, -4], [-101, 4], [-60, -23.6], [-60, 27.6], [-49, -20], [-49, 20], [-20, -4.6], [-14, 15], [14, -15], [22, 9], [28.6, -7.4], [40, 12], [62, -8], [70, 8], [88, -9], [92, 13], [-80, -23.6], [-80, 27.6], [0, -44], [0, 44], [48, -30], [48, 30]]) { const [x, z] = plaza(u, v), [s, d] = way.near(x, z); if (abs(d) > way.half(s) + 1.4) lamps.push({x, z, look: AXIS}); }
  return {trees, benches, lamps}; }
export function makePlaza(world, way, {halos}) {
  const at = plan(world, way), parts = new Map(), part = (x, z) => { const k = floor((x - 2010) / 52) * 9 + floor((z + 1420) / 52); if (!parts.has(k)) parts.set(k, [new Craft(), new Craft()]); return parts.get(k); }, ground = way.ground, A = [pollard(3), pollard(11), pollard(5, true), pollard(17, true)], face = (x, z, th) => frame([x, ground(x, z), z], [-cos(th), 0, -sin(th)], [sin(th), 0, -cos(th)]);
  at.trees.forEach((p, i) => { p.kind = (p.elm ? 2 : 0) + (rnd(i * 3 + 9) < .5 ? 0 : 1); });
  const kinds = A.map((q, k) => ({name: `pollarded ${k < 2 ? 'plane' : 'elm'} ${k % 2 + 1}`, green: q.green, wood: {P: q.P, sides: 8, lift: q.lift}, shade: q.shade, far: 210, all: at.trees.filter(p => p.kind === k)}));
  at.benches.forEach((b, i) => { const [x, z] = b.x === undefined ? plaza(b.u, b.v) : [b.x, b.z]; b.x = x; b.z = z; const [K, far] = part(x, z); b.y = longBench(K, face(x, z, b.look), b.L, i, ground, undefined, far) + ground(x, z); });
  for (const l of at.lamps) { const [K, far] = part(l.x, l.z), F = face(l.x, l.z, l.look); halos.push(lamp(K, F, 0, 3.5)); lamp(far, F, 0, 3.5); }
  for (const [s, d] of [[762.2, -5.7], [765.6, 5.7], [787.9, 5.7], [827.4, -6.6], [830.8, 5.7], [864.2, -6.7]]) { const [x, z] = way.xz(s, d), [K, far] = part(x, z), F = face(x, z, way.th(s)); bin(K, F); far.box(F, -.22, .22, -.1, .87, -.22, .22, [.036, .088, .050], PAINT); }
  const meshes = [...parts.values()].flatMap(([K, far]) => [...both(K, {name: 'benches of the plaza', max: 46, fine: 22, shadow: true}), put(far, {name: 'benches of the plaza, afar', min: 46, max: 175, shadow: false})]).filter(Boolean); return {kinds, meshes, ...at};
}
