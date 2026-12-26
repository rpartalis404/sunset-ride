// WHO IS OUT TONIGHT, AND WHERE. One list along the whole way to the sea: people, their dogs and things, birds on the wires.
//   settlePlaces(folk, world)      fills folk with everybody; those who matter later stand in folk.who (known.js)
// A road hands out places: road.to(u, v) = u meters along, v meters to the right of its middle when one rides toward the sea. On Kirkham and Judah u is meters west of 33rd Avenue, on the hill it is the ride's own meter.
// Nobody stands in the road: walkers keep to the free line between trees and front steps (line.js, measured from the street's own triangles), everybody else stands in a driveway, because no bin, bed or planted strip ever stands there.
// After houses or shops changed: node src/folk/check.mjs --line, then node src/folk/check.mjs says who stands in something.
import {lerp, ss, rnd, clampTo, W, D3, westOf, northOf} from '../shared/frame.js';
import {JUDAH, A43, SUNSET} from '../world/land.js';
import {poleAt} from '../street/furniture.js';
import {J} from './body.js';
import {GAIT} from './poses.js';
import {Solid} from './solid.js';
import {cup, mug, board, cart, line, ball, bag, hose, jug, phone, guitar, chair, bench, hoop, van, bike, BIKES, chalk, openGarage, trestles, bikeStand} from './props.js';
import {dog, dogRest, dogGo, dogStand, dogSit, G, BUILD, bird, birdRest, birdPose, birdLife} from './animals.js';
import {known, ridePose} from './known.js';
import {Crossing} from './cross.js';
import {makeMoments} from './moments.js';
import {PARKLET, ISLAND} from '../judah/where.js';
import {LINE, FLIGHT} from './line.js';
import {SWAP} from './clothes.js';
import {skateboard} from './gear.js';
import {TRAIL} from './trail.js';
import {settlePark} from './park.js';
import {settleFriday} from './friday.js';
import {LIGHT, has} from '../shared/device.js';
const {sin, cos, abs, max, min, atan2, hypot, round, PI} = Math;

/* ---- the wardrobe: complete outfits, as one meets them on a cool evening. who | top | legs | feet | hat | hair | more. None of them looks like one of the two players: no cream top on a man with a beard or an orange beanie, no sea-green jacket on a woman with long light hair ---- */
const GROWN = `m|puffy navy|straight denim|sneakers white|beanie mustard|short brown
f|coat camel|slim coal|boots black|-|bob dark|neck scarf cream
m|shirt rust|work khaki|boots brown|cap navy|short black|beard .8
f|hoodie sage|leggings black|sneakers rust|-|tail chestnut
f|puffy olive|slim denim|sneakers cream|beanie coal|long brown
m|sweater gray|straight navy|sneakers coal|-|crop black
f|shell mustard|slim coal|boots brown|hood|long dark
m|vest coal olive|work brown|boots brown|beanie forest|short fair|beard .6
f|dress wine|leggings coal|boots black|-|long red|neck scarf gray
m|hoodie coal|sweats gray|sneakers white|hood|short dark
f|sweater cream|wide rust|sneakers white|-|bun black
m|shell teal|straight coal|sneakers gray|cap olive|short gray
f|vest plum cream|slim denim|boots brown|beanie wine|bob fair
m|coat coal|slim navy|boots black|-|shaggy dark|neck scarf mustard
f|puffy brick|leggings navy|sneakers white|-|curly black
m|shirt forest|straight denim|sneakers cream|-|curly dark|beard .5
f|hoodie lilac|slim pale|sneakers coal|cap cream|tail dark
m|sweater olive|work khaki|boots brown|flat brown|short white|beard .7
f|coat navy|wide cream|sneakers rust|beanie gray|long chestnut
m|puffy sand|straight coal|sneakers navy|-|short black
f|shirt blue|straight denim|sneakers white|sun sand|bob gray
m|tee brick|work olive|sneakers coal|beanie navy|shaggy brown|beard .9
f|shell sky|leggings coal|sneakers mustard|-|tail black
m|vest rust gray|slim denim|boots brown|cap coal|crop dark
f|sweater mustard|slim navy|boots camel|-|long black|extra bag brown
m|hoodie wine|straight pale|sneakers white|beanie coal|short chestnut
f|puffy cream|slim black|boots brown|beanie teal|curly brown
m|coat olive|straight denim|boots brown|-|bald gray|beard .8`.split('\n');
const OLD = `f|coat plum|straight gray|boots brown|sun sand|bun white
m|sweater brown|wide khaki|sneakers gray|flat coal|bald gray|neck shirt cream
f|vest rose cream|wide coal|sneakers white|-|bob white
m|shell navy|straight gray|boots black|cap sand|short white
f|sweater teal|wide brown|sneakers gray|tall wine|bun gray
m|shirt sky|work khaki|sneakers cream|sun sage|short gray`.split('\n');
const KIDS = `f|hoodie mustard|leggings navy|sneakers white|-|curly black
m|puffy sky|straight denim|sneakers rust|beanie rust|short brown
f|dress rose|leggings cream|sneakers teal|-|tail red
m|tee sage|shorts navy|sneakers coal|cap brick|short black
f|shell brick|slim denim|boots teal|hood|long dark
m|sweater blue|straight khaki|sneakers white|-|shaggy fair`.split('\n');
const SURF = `m|wetsuit black teal|wetsuit black|bare|-|shaggy fair
f|wetsuit coal|wetsuit coal|bare|-|long brown
m|hoodie olive|shorts navy|bare|hood|short dark
m|wetsuit black rust|wetsuit black|bare|-|curly dark
f|wetsuit navy|wetsuit navy|bare|-|tail black
m|wetsuit black|wetsuit black|bare|-|short gray|beard .7
f|puffy plum|wetsuit black|bare|beanie gray|long dark`.split('\n');
const RUN = `f|tee lilac|leggings coal|sneakers orange|-|tail brown
m|tee coal|shorts black|sneakers sky|-|crop black
f|shell sage|leggings navy|sneakers white|cap cream|tail chestnut
m|sweater navy|shorts gray|sneakers rust|beanie gray|short fair`.split('\n');
/* eight more that nobody gets by turn, only in exchange (clothes.js), so that all others keep theirs */
const TURN = GROWN.length, KIN = KIDS.length; GROWN.push(...`m|coat camel|straight navy|boots brown|beanie coal|short dark|neck scarf wine
f|shirt rose|wide navy|sneakers white|-|curly chestnut
m|puffy forest|work khaki|boots brown|-|shaggy fair
f|sweater plum|slim denim|sneakers cream|-|tail fair
m|shirt navy|straight khaki|sneakers white|-|crop black
f|shell forest|leggings black|sneakers cream|beanie rose|bob brown
m|sweater wine|straight coal|sneakers white|cap cream|short brown|beard .4
f|coat sage|slim coal|boots black|sun cream|long dark`.split('\n'));
KIDS.push(...`f|puffy brick|slim denim|sneakers cream|beanie cream|long dark
m|sweater mustard|straight navy|sneakers white|-|short black
f|shell teal|leggings coal|sneakers rust|-|bob fair
m|hoodie forest|sweats gray|sneakers white|cap rust|crop dark
f|sweater rose|slim navy|boots brown|-|bun chestnut
m|puffy olive|work khaki|sneakers cream|beanie mustard|shaggy red`.split('\n'));
export const OUTFITS = {grown: GROWN, old: OLD, kid: KIDS, surf: SURF, run: RUN};
/** one of these outfits on somebody: the seed gives height, build, skin and face */
export function dress(text, seed, o = {}) {
  const [sex, top, legs, feet, hat, hair, ...more] = text.split('|').map(s => s.trim()), f = sex === 'f', r = k => rnd(seed * 23 + k), pale = /fair|red|chestnut/.test(hair), two = s => s === '-' ? undefined : s.split(' ');
  const q = {seed, tall: (f ? .92 : .985) + .075 * r(1), wide: (f ? .84 : .95) + .16 * r(2), bust: f ? .5 + .4 * r(3) : 0, hips: f ? .4 + .5 * r(4) : 0, belly: r(5) < .3 ? .3 + .5 * r(6) : 0, skin: pale ? r(7) * 2 | 0 : r(7) * 7 | 0, face: r(8) * 8 | 0, top: two(top), legs: two(legs), feet: two(feet), hair: two(hair)};
  if (hat !== '-') q.hat = two(hat); for (const m of more) { const [k, ...v] = m.split(' '); q[k] = v.length > 1 ? v : +v[0]; } return Object.assign(q, o);
}

/* ---- roads ---- */
export function roads({land, skate, park, glade}) {
  const {way} = skate, pt = {}, west = atan2(D3[0], -D3[1]), flat = (x, z) => land.ground(westOf(x, z), northOf(x, z)), xz = p => [p[0], p[2]];
  // the free line: how far from the middle one walks at u, on side 1 (right) or -1
  const free = k => { const L = {}; for (const side of [1, -1]) { const [a0, text, v0 = 9] = LINE[k + side] ?? TRAIL[k + side], v = Array.from(text, c => v0 + parseInt(c, 36) * .1), n = v.length; L[side] = a => { let sum = 0; for (let j = -2; j <= 2; j++) { const f = clampTo(a - a0 + j, 0, n - 1.001), i = f | 0; sum += lerp(v[i], v[i + 1], f - i); } return side * sum / 5; }; } return (side, a) => L[side](a); };
  const nearest = (x, z) => { let best = 1e9, s = 0; const look = (a, b, k) => { for (let i = max(0, a); i < min(way.n, b); i += k) { const e = (way.x[i] - x) ** 2 + (way.z[i] - z) ** 2; if (e < best) { best = e; s = i; } } }; const a = max(0, last - 60); look(a, min(2830, last + 66), 6); if (best > 100 || s === a && a || s >= last + 60) { best = 1e9; look(0, 2830, 6); } last = s - s % 6; const c = s; look(c - 7, c + 8, 1); return s; }; let last = 0;
  return {
    kirkham: {to: (a, d) => xz(W(a, d, 0)), th: () => west, ground: flat, at: a => a + 4389, mid: 0, line: free('K')}, judah: {to: (a, d) => xz(W(a, JUDAH + d, 0)), th: () => west, ground: flat, at: a => a + 4596.6, mid: JUDAH, line: free('J')}, ave43: {to: (d, e) => xz(W(A43 - e, d, 0)), th: () => west + PI / 2, ground: flat, at: d => d + 5334},
    // the trail through the park: u is its own meter
    park: park && glade ? {to: (s, d) => { park.way.point(s, d, pt); return [pt.x, pt.z]; }, th: s => park.way.point(s, 0, pt).th, at: s => s, ground: Object.assign((x, z) => glade.ground(x, z), {even: true}), line: free('P'), two: free('Q')} : null,
    hill: {to: (s, d) => { way.point(s, d, pt); return [pt.x, pt.z]; }, th: s => way.point(s, 0, pt).th, at: s => s, ground: (x, z) => { const s = nearest(x, z), h = skate.hill; if (!h || s > 2764) return skate.base(x, z, s) + skate.rise(x, z, s); const q = h.near(x, z, s); return h.at(q[0], q[1], x, z, q[2]) + h.rise(q[0], q[1]); }},   // the same sum as in rules/course.js, with one search instead of two
  };
}
/** the corners of a way along the free line of a sidewalk, from a0 to a1 */
export const along = (road, side, a0, a1) => { const n = max(1, round(abs(a1 - a0) / 1.5)); return Array.from({length: n + 1}, (_, i) => { const a = lerp(a0, a1, i / n); return [a, road.line(side, a)]; }); };
/** a way there and back along corners [[u, v], ...], for one group: rounded corners, a small turn at both ends. turn: radius of that turn, gap: distance between the way out and the way home
 *  steps(n, aside) -> the middle of n steps, line(aside) -> the same as a table for a dog, long = meters all around. stride(n, aside) -> the same for somebody who runs: his steps get short where he turns; full = the way's length counted in full strides */
export function path(road, corners, o) { let q = null; const now = () => q ??= laid(road, corners, o); return {road, corners, /** light version: is anybody out on it? */ on: null, get long() { return now().long; }, get full() { return now().full; }, stride: (...a) => now().stride(...a), at: (...a) => now().at(...a), steps: (...a) => now().steps(...a), line: (...a) => now().line(...a)}; }   // laid only when somebody walks there
function laid(road, corners, {turn = .45, gap = 0, soft = 1.4} = {}) {
  const C = [], add = (u, v) => { const l = C.at(-1); if (!l || hypot(l[0] - u, l[1] - v) > .02) C.push([u, v]); };
  corners.forEach(([u, v], i) => { const a = corners[i - 1], b = corners[i + 1]; if (!a || !b) return add(u, v); const la = hypot(a[0] - u, a[1] - v), lb = hypot(b[0] - u, b[1] - v), k = min(soft, la / 2, lb / 2), p = [lerp(u, a[0], k / la), lerp(v, a[1], k / la)], q = [lerp(u, b[0], k / lb), lerp(v, b[1], k / lb)]; for (let j = 0; j <= 14; j++) { const t = j / 14; add((1 - t) ** 2 * p[0] + 2 * t * (1 - t) * u + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * v + t * t * q[1]); } });
  // the middle line in small pieces, then out on one side of it, around, and home on the other
  const F = []; for (let i = 0; i + 1 < C.length; i++) { const [a, b] = C[i], [c, d] = C[i + 1], n = max(1, round(hypot(c - a, d - b) / .12)); for (let k = 0; k < n; k++) F.push([lerp(a, c, k / n), lerp(b, d, k / n)]); } F.push(C.at(-1)); const m = F.length, S = [0]; for (let i = 1; i < m; i++) S.push(S[i - 1] + hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1])); const long = S[m - 1];
  const side = (i, w) => { const a = F[max(0, i - 1)], b = F[min(m - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, h = lerp(turn, gap / 2, ss(0, 1.7, min(S[i], long - S[i]))); return [F[i][0] - (b[1] - a[1]) / l * h * w, F[i][1] + (b[0] - a[0]) / l * h * w]; }, cap = (i, w) => { const a = F[max(0, i - 1)], b = F[min(m - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l * w, y = (b[1] - a[1]) / l * w, out = []; for (let k = 1; k < 14; k++) { const t = k / 14 * PI; out.push([F[i][0] + (x * sin(t) - y * cos(t)) * turn, F[i][1] + (y * sin(t) + x * cos(t)) * turn]); } return out; };
  const loop = []; for (let i = 0; i < m; i++) loop.push(side(i, 1)); loop.push(...cap(m - 1, 1)); for (let i = m - 1; i >= 0; i--) loop.push(side(i, -1)); loop.push(...cap(0, -1));
  const P = loop.map(([u, v]) => road.to(u, v)), n = P.length, A = [0]; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A.push(A[i] + hypot(b[0] - a[0], b[1] - a[1])); } const L = A[n];
  const at = (s, aside) => { s = ((s % L) + L) % L; let lo = 0, hi = n; while (hi - lo > 1) { const c = lo + hi >> 1; if (A[c] <= s) lo = c; else hi = c; } const a = P[lo], b = P[(lo + 1) % n], z = P[(lo + n - 2) % n], y = P[(lo + 3) % n], f = (s - A[lo]) / (A[lo + 1] - A[lo] || 1), l = hypot(y[0] - z[0], y[1] - z[1]) || 1, tx = (y[0] - z[0]) / l, tz = (y[1] - z[1]) / l; return [lerp(a[0], b[0], f) - tz * aside, lerp(a[1], b[1], f) + tx * aside, atan2(tx, -tz)]; };
  // where one turns round the strides shrink to two fifths, a few meters before and after they are whole again
  const T0 = [A[m - 1], A[m + 13]], T1 = [A[2 * m + 12], L], off = (s, [a, b]) => { const c = (a + b) / 2, h = (b - a) / 2; let e = abs(s - c); e = min(e, L - e); return max(0, e - h); }, short = s => lerp(.40, 1, ss(.2, 3.4, min(off(s, T0), off(s, T1)))), NB = 1200, sum = [0]; for (let i = 0; i < NB; i++) sum.push(sum[i] + L / NB / short((i + .5) / NB * L)); const full = sum[NB];
  const stride = (k, aside = 0) => { const out = []; let j = 0; for (let i = 0; i < k; i++) { const w = i / k * full; while (sum[j + 1] < w) j++; const q = at((j + (w - sum[j]) / (sum[j + 1] - sum[j])) / NB * L, aside); out.push([q[0], q[1]]); } return out; };
  return {road, long: L, full, stride, at, steps: (k, aside = 0) => Array.from({length: k}, (_, i) => { const q = at(i / k * L, aside); return [q[0], q[1]]; }),
    line(aside = 0) { const k = round(L / .11), a = new Float64Array(k * 4); const every = !LIGHT ? 1 : road.ground.even ? 4 : 2; for (let i = 0; i < k; i++) { const [x, z, th] = at(i / k * L, aside); a.set([x, i % every ? 0 : road.ground(x, z), z, th], i * 4); } if (every > 1) for (let i = 0; i < k; i++) if (i % every) { const b = i - i % every, c = (b + every) % k - (b + every >= k ? (b + every) % k : 0); a[i * 4 + 1] = lerp(a[b * 4 + 1], a[c * 4 + 1], (i - b) / every); } return {a, n: k, L}; }};
}

/* ---- what people do together. Everything here is a few calls of folk.add, folk.walker, folk.beast and folk.still ---- */
export class Scenes {
  constructor(folk, world) {
    this.folk = folk; this.world = world; this.road = roads(world); this.n = 0; this.kinds = {}; this.talks = []; this.kennel = new Map(); const {placed, land} = world;
    this.doors = placed.filter(l => l.ax && l.g !== undefined && (l.street === 'K' || l.street === 'J')).map(l => ({a: l.g, side: l.side, deep: abs(l.m[1] - (l.street === 'J' ? JUDAH : 0)), street: l.street, l}));
  }
  /** the next outfit of a kind on somebody new. grip: which hand is closed */
  who(kind, o = {}) { const list = OUTFITS[kind], i = this.kinds[kind] = (this.kinds[kind] ?? -1) + 1, n = this.n++, k = list[SWAP[n]] ? SWAP[n] : i % (kind === 'grown' ? TURN : kind === 'kid' ? KIN : list.length); return this.wear(kind, k, {turn: n, ...o}); }
  /** outfit number k of a list: whoever chooses his clothes himself has turn -1 */
  wear(kind, k, o = {}) { const base = {grown: 100, old: 300, kid: 400, surf: 500, run: 600}[kind]; return dress(OUTFITS[kind][k], base + k, {turn: -1, list: kind, no: k, ...(kind === 'kid' ? {child: 1, tall: .86 + .28 * rnd(base + k)} : kind === 'old' ? {old: 1, tall: .90 + .06 * rnd(base + k)} : kind === 'run' ? {grip: [1, 1]} : {}), ...o}); }
  /** the avenue number n as meters west of 33rd */
  ave(n) { return this.world.T.aves.find(q => parseInt(q[1]) === n)[0]; }
  /** the driveway nearest to a, on that side: {a, deep: how far the front stands from the middle of the road} */
  door(a, side, street = 'K') { let best = null, far = 1e9; for (const d of this.doors) if (d.side === side && d.street === street && abs(d.a - a) < far) { far = abs(d.a - a); best = d; } return best; }
  // whoever sits wears nothing long: a coat or a dress would stand around the knees like a bell
  stand(spec, road, u, v, [du, dv], high = 'pockets', pose = {}, props = []) { const cut = pose.low === 'sit' ? {coat: 'shell', dress: 'sweater'}[spec.top[0]] : null; if (cut) spec = {...spec, top: [cut, spec.top[1]], legs: spec.legs[0] === 'bare' ? ['straight', 'denim'] : spec.legs}; const p = this.folk.add(spec, {low: 'stand', high, ...pose}, props), [x, z] = road.to(u, v); p.wide0 = abs(v); p.zone = this.zone(road, u); this.folk.place(p, x, z, road.th(u) + atan2(dv, du), road.ground); return p; }
  /** the end of Judah Street, the dune and the beach are seen from the street and from the water */
  zone(road, u) { const z = this.folk.zone; return z === 'street' && road === this.road.judah && u > 1550 ? 'log' : z; }
  still(make, road, u, v, [du, dv], far, ...o) { const [x, z] = road.to(u, v), s = new Solid().world(x, road.ground(x, z), z, road.th(u) + atan2(dv, du)); make(s, ...o); const q = this.folk.still(s, x, z, far); q.zone = this.zone(road, u); q.y = road.ground(x, z); q.th = road.th(u) + atan2(dv, du); return q; }
  walk(spec, gait, way, {aside = 0, start = 0, n, high = 'swing', props = [], ...pose} = {}) {
    if (LIGHT) { const [u, v] = way.corners[way.corners.length >> 1], zone = this.zone(way.road, u), [x, z] = way.road.to(u, v); way.on ??= this.folk.takes(x, z, abs(v), zone); if (!way.on) return Object.assign(this.folk.add(spec, {low: 'walk', high, ...pose}, []), {way, zone, out: true, gone: true, x, z, track: new Float64Array(8), mid: Float64Array.of(x, z, x, z), over: new Float32Array(2), q0: 0, pace: 1, gait: GAIT[gait].n, reach: 0}); }
    const g = GAIT[gait], S = (spec.tall ?? 1) * lerp(1, .70, spec.child ?? 0), runs = gait === 'jog', k = n ?? 2 * round((runs ? way.full : way.long) / (g.n[0] * S) / 2); return Object.assign(this.folk.walker(spec, gait, runs ? way.stride(k, aside) : way.steps(k, aside), way.road.ground, high, props, pose, start), {way}); }
  /** a dog's shape, made once for each build, coat and collar */
  pup(build, coat, collar, fine = false) { const k = build + '|' + coat + '|' + collar + '|' + fine; if (!this.kennel.has(k)) this.kennel.set(k, dog(build, coat, collar, fine)); return this.kennel.get(k); }
  dogAt(road, u, v, [du, dv], pose, build, coat, o = {}) { const [x, z] = road.to(u, v); return this.folk.beast([this.pup(build, coat, o.color ?? 0xb4452f)], dogRest(build), pose, {build, x, z, y: road.ground(x, z), th: road.th(u) + atan2(dv, du), collar: G.collar, joy: .6, far: 170, dog: true, flat: [.26, .48, .60], ground: road.ground, ...o}); }
  /** a dog on a leash, a good meter ahead of the walker p. It stops to sniff now and then, without stopping its feet */
  leash(p, build, coat, {ahead = build ? 1.05 : 1.3, aside = .22, color = 0xb4452f, trot = build === 1} = {}) {
    if (p.out) return p.leash = this.folk.beast([], dogRest(build), dogGo, {build, owner: p, out: true, gone: true, x: p.x, z: p.z, dog: true});
    const way = p.way.line(aside), n = p.mid.length / 2, v = trot ? BUILD[build].trot : BUILD[build].walk, a = this.folk.beast([this.pup(build, coat, color)], dogRest(build), dogGo, {build, way, stride: way.L / max(1, round(way.L / v)), trot, s: 0, sniff: 0, collar: G.collar, joy: .7, pant: 1, far: 170, dog: true, flat: [.26, .54, .56], ground: p.ground}), o = a.o;
    a.x = p.x; a.z = p.z; a.y = p.y; a.each = (a, t) => { a.s = (p.q0 + t * p.pace) / n * way.L + ahead + .12 * sin(t * .5 + o); const f = t / 13 + o; a.sniff = trot ? 0 : ss(.0, .05, f - Math.floor(f)) * ss(.26, .20, f - Math.floor(f)); }; p.leash = a; a.owner = p; return a;
  }
  dogWalker(spec, gait, way, build, coat, o = {}) { const side = o.side ?? -1, p = this.walk(spec, gait, way, {high: 'leash', props: [line(J.A, J.B, .10, .0055, o.color ?? 0xb4452f)], side, ...o.pose, start: o.start ?? 0}); this.leash(p, build, coat, {aside: side < 0 ? .24 : -.24, ...o}); return p; }
  /** side by side, in step or nearly */
  pair(a, b, gait, way, {apart = .30, ...o} = {}) { const p = this.walk(a, gait, way, {aside: apart, gaze: .18, talks: 1, waves: o.a?.props ? 0 : -1, ...o, ...o.a}), n = p.mid.length / 2, q = this.walk(b, gait, way, {aside: -apart, gaze: -.18, n, waves: o.b?.props ? 0 : 1, ...o, ...o.b}); q.pace = p.pace; q.q0 = p.q0 + .16; q.boss = p; this.talks.push(p); return [p, q]; }
  /** hand in hand: the small one takes three steps while the tall one takes two */
  withChild(big, small, gait, way, {wide = .33, ...o} = {}) { const p = this.walk({...big, grip: [.85, big.grip?.[1] ?? 0]}, gait, way, {aside: wide, high: 'lead', side: 1, leads: 1, ...o}), n = p.mid.length / 2, S = small.tall * .70, k = 2 * round(n * 3 / 4), q = this.walk({...small, grip: [small.grip?.[0] ?? 0, .08]}, 'child', way, {aside: -wide, n: k, high: 'lead', side: -1, hold: .70, apart: .235, pace: p.pace * k / n, ...o.kid}); q.q0 = p.q0 * k / n + .05; q.S = S; q.mate = p; p.spec = big; q.spec = small; return [p, q]; }
  /** two who talk, turned to each other, each with a cup or free hands */
  talk(a, b, road, u, v, {apart = .92, turn = .5, cups = 3} = {}) { const x = cos(turn) * apart / 2, y = sin(turn) * apart / 2, A = this.stand({...a, grip: [0, cups & 1 ? 1 : 0]}, road, u - x, v - y, [x, y + .12], cups & 1 ? 'cup' : 'crossed', {talks: 1, roam: .25, gaze: -.05, v: .3}, cups & 1 ? [CUP] : []), B = this.stand({...b, grip: [0, cups & 2 ? 1 : 0]}, road, u + x, v + y, [-x, -y + .16], cups & 2 ? 'cup' : 'pockets', {roam: .3, gaze: .06, v: .7}, cups & 2 ? [MUG] : []); B.boss = A; this.talks.push(A); return [A, B]; }
  /** on a bench or a chair that the street already has. u, v: the middle of the seat; high: its height */
  sitOn(spec, road, u, v, to, high = 'thighs', pose = {}, props = [], seat = .455) { return this.stand(spec, road, u, v, to, high, {low: 'sit', seat, real: 1, ...pose}, props); }
  /** on a chair or a bench that comes along. kind: 0 a wooden chair, 1 a low folding chair, 2 a bench for two, 3 the other place on that bench */
  sit(spec, road, u, v, to, high = 'thighs', kind = 0, pose = {}, props = [], color) { if (kind < 3) this.still(kind === 2 ? bench : (s, ...o) => chair(s, ...o), road, u, v, to, 120, color ?? [0x9a6b43, 0x3f6b70, 0x8a6a4e][kind], kind); const p = this.stand(spec, road, u, v, to, high, {low: 'sit', seat: [.45, .30, .43, .15][kind], ...pose}, props); return p; }
}
export const CUP = cup(), MUG = mug(), CUP2 = cup(0x5b4332, 0xe2d8c0), BOARDS = [board(0), board(1, 0xf0e6d0, 0x3f6b70), board(0, 0xe6d9a8, 0x35526d), board(0, 0xcfe0dc, 0xa5532f), board(1, 0xe9c9a0, 0x7b2f2b)], BAG = bag(), BAG2 = bag(0x8b9a7c), CART = cart(), CART2 = cart(0x3f5a4a), HOSE = hose(), PHONE = phone(), JUG = jug(), BALL = ball(), GUITAR = guitar(), GUITAR2 = guitar(0x8a5a34), SKATE = skateboard(-1);

export function settlePlaces(folk, world) {
  const S = new Scenes(folk, world), {kirkham: K, judah: Ju, ave43: A4, hill: H} = S.road, {land, skate} = world, half = s => skate.half[round(s)], W0 = [1, 0];
  // a way on Kirkham's sidewalk s (1 north), straight over the avenues on their crosswalks. [n, m]: m meters west of avenue n
  const go = (s, [n, m], [k, q], o) => path(K, along(K, s, S.ave(n) + m, S.ave(k) + q), o);
  const flights = l => FLIGHT[l.side].some(a => abs(a - flight(l)) < .6);
  // on the second of somebody's front steps, feet on the sidewalk. The flights end where the front does, across from the garage (street/fronts.js). x: to the side of the middle
  const flight = l => l.g - l.lo < l.hi - l.g ? l.hi - 1.235 : l.lo + 1.235, step = (n, m, s, spec, high = 'knees', x = 0, pose = {}, props = []) => { const a0 = S.ave(n) + m, l = S.doors.filter(q => q.side === s && q.street === 'K' && flights(q.l)).reduce((b, q) => abs(flight(q.l) - a0) < abs(flight(b.l) - a0) ? q : b).l, a = flight(l) + x, d = s * (abs(l.m[1]) - .70); return S.sitOn(spec, K, a, d, [.28, -s], high, pose, props, l.gy + .374 - land.ground(a, d)); };
  // a place in a driveway: x to the side of its middle, back: how far in front of the house
  const gate = (n, m, s, x = 0, back = 1.15) => { const d = S.door(S.ave(n) + m, s); return [d.a + x, s * (d.deep - back)]; };
  const out = s => [0, -s], sea = s => [1, -.25 * s], G1 = [0, 1], GB = [1, 1];
  const water = (n, m, s, spec) => { const [a, d] = gate(n, m, s, 0, 1.0), dir = S.door(S.ave(n) + m, s).l, w = dir.g - dir.lo > dir.hi - dir.g ? -1 : 1, p = S.stand({...spec, grip: GB}, K, a + w * .7, d - s * .5, [w * .9, -s * .55], 'hose', {side: -1, reel: [.55, .06, -.7]}, [HOSE]); return p; };

  // a spot on the sidewalk m meters west of avenue n
  const spot = (n, m, s, v = 9.8) => [S.ave(n) + m, s * v];
  // somebody who stands on the front stairs, high enough to look over the cars, and leans on the wall beside them. The house has to have the long flight (fronts.js): k steps up
  const stairs = (n, m, s, spec, high = 'wall', o = {}, props = []) => { const a0 = S.ave(n) + m, l = S.doors.find(q => q.side === s && q.street === 'K' && abs(flight(q.l) - a0) < 3 && flights(q.l))?.l, k = 4; if (!l) return null; const a = flight(l) + .29, d = s * (abs(l.m[1]) + 1.02 - (k - .5) * .21), up = l.gy + 2.62 / 14 * k, wall = 1.79 - (up - l.gy); return S.stand(spec, {...K, ground: () => up}, a, d, [1, -.12 * s], high === 'wall' ? 'holds' : high, {v: rnd(n * 5 + m), kindly: 2, up: true, ...(high === 'wall' ? {hands: [.17, wall, .38, -.13, wall, .41], stoop: .15, bent: .04} : {}), ...o}, props); };
  // two who sit on the curb with their feet in the gutter
  const curb = (n, m, s, who, o = [{}, {}], props = [[], []]) => who.map((q, i) => S.stand(q, K, S.ave(n) + m + (i ? .42 : -.42), s * 7.86, [i ? -.10 : .16, -s], ['knees', 'thighs'][i], {low: 'sit', seat: .16, v: .3 + .4 * i, kindly: 2, ...o[i]}, props[i]));

  /* === the hill, from the tower to the steps: somebody every 120 meters === */
  const h = (s, side) => side * (half(s) + 1.56), up = (a, b, side, o) => path(H, Array.from({length: Math.ceil((b - a) / 6) + 1}, (_, i, q) => { const s = min(b, a + i * 6); return [s, h(s, side)]; }), {turn: .34, soft: .1, ...o});
  S.stand(S.who('grown'), H, 34, h(34, 1), sea(-1), 'pockets', {v: .4}); S.stand(S.who('grown', {grip: G1}), H, 34.9, h(34.9, 1) + .15, [1, -.4], 'cup', {v: .7}, [CUP]);
  S.walk(S.who('run'), 'jog', up(96, 210, -1)); S.dogWalker(S.who('grown', {grip: G1}), 'stroll', up(238, 318, 1), 0, 0); S.talk(S.who('grown'), S.who('grown'), H, 384, h(384, -1), {turn: .2, cups: 0});
  S.dogWalker(S.who('old', {grip: G1}), 'old', up(590, 640, -1), 1, 3, {trot: false}); S.walk(S.who('run'), 'jog', up(700, 830, 1), {start: .4}); S.stand(S.who('grown', {grip: G1}), H, 868, h(868, -1), sea(1), 'phone', {}, [PHONE]);
  S.sit(S.who('grown'), H, 1002, half(1002) + 2.9, [.8, -1], 'thighs', 2, {v: .3}); S.pair(S.who('grown'), S.who('grown'), 'stroll', up(1078, 1150, -1, {turn: .5})); { const p = S.stand(S.who('grown', {grip: G1}), H, 1236, h(1236, 1), [-.4, -1], 'leash', {side: -1}, [LEASH]), a = S.dogAt(H, 1237.4, h(1237.4, 1) + .5, [.7, 1], dogStand, 0, 2, {sniff: 1}); p.leash = a; }
  S.sit(S.who('grown', {grip: G1}), H, 1499, -(half(1499) + 2.8), [-.6, 1], 'sitCup', 2, {v: .2}, [CUP]); S.walk(S.who('grown', {extra: ['pack', 'olive']}), 'brisk', up(1590, 1668, 1)); S.stand(S.who('old'), H, 1742, h(1742, -1), sea(1), 'crossed'); S.withChild(S.who('grown'), S.who('kid'), 'stroll', up(1836, 1892, 1, {turn: .5})); S.walk(S.who('run'), 'jog', up(1930, 2070, -1), {start: .7});
  S.talk(S.who('grown'), S.who('grown'), H, 2118, h(2118, 1), {turn: .3, cups: 1}); S.walk(S.who('old', {grip: GB}), 'cart', up(2196, 2246, -1), {high: 'cart', props: [CART], stoop: .10}); S.walk(S.who('grown', {grip: G1}), 'brisk', up(2330, 2412, 1), {high: 'bag', side: -1, props: [BAG]}); S.stand(S.who('old'), H, 2470, -half(2470) - 2.9, sea(1), 'clouds', {low: 'taichi', easy: 0});
  S.stand(S.who('grown'), H, 2584, h(2584, 1), W0, 'pockets', {v: .8}); S.dogWalker(S.who('grown', {grip: G1}), 'brisk', up(2622, 2690, -1), 0, 1, {trot: true});

  /* === Kirkham: from the foot of the steps to 43rd. North is the rider's right === */
  const N = 1, Z = -1, T5 = {turn: .5}, dogs = (gait, way, build, coat, o) => S.dogWalker(S.who(gait === 'old' ? 'old' : 'grown', {grip: G1}), gait, way, build, coat, o), surfer = (way, k, o = {}) => S.walk(S.who('surf', {grip: G1}), 'beach', way, {high: 'board', side: 1, props: [BOARDS[k]], ...o}), cart = (way, c, o) => S.walk(S.who('old', {grip: GB}), 'cart', way, {high: 'cart', props: [c], stoop: .13, ...o}), man = (n, m, s, high, props = [], x = 0, back = 1.15, o = {}) => S.stand(S.who('grown', {grip: props.length ? G1 : [0, 0]}), K, ...gate(n, m, s, x, back), sea(s), high, {v: rnd(n * 7 + m), ...o}, props);
  // 17th to 19th
  S.sit(S.who('grown', {grip: G1}), K, ...gate(17, -40, Z, .2, .75), sea(Z), 'sitCup', 0, {v: .3}, [CUP]); dogs('stroll', go(N, [17, 13], [17, 47]), 0, 0, {start: .15}); water(17, 44, Z, S.who('old')); S.walk(S.who('run'), 'jog', go(N, [18, 12], [18, 72]), {start: .3}); S.pair(S.who('grown'), S.who('grown'), 'stroll', go(Z, [17, 62], [17, 87], T5), {start: .6}); stairs(18, 44, Z, S.who('grown', {grip: G1}), 'cup', {v: .3}, [CUP2]);
  // the light at 19th: two wait, one with a bag; behind it the grandmother with her cart
  { const a = S.ave(19); S.stand(S.who('grown', {grip: G1}), K, a - 13.4, 9.3, [-.15, -1], 'bag', {side: -1}, [BAG]); S.stand(S.who('grown'), K, a - 12.3, 9.7, [.2, -1], 'pockets'); } cart(go(Z, [19, 16], [19, 62]), CART2, {start: .1}); S.walk(S.who('grown', {extra: ['bag', 'camel']}), 'brisk', go(N, [19, 20], [20, 26]), {start: .3}); S.sit(S.who('grown', {grip: GB}), K, ...gate(19, 78, Z, 0, .8), [.3, 1], 'guitar', 0, {beat: null}, [GUITAR]);
  // 20th to 22nd
  S.withChild(S.who('grown'), S.who('kid'), 'stroll', go(Z, [20, 14], [20, 79], T5), {start: .2, wide: .25}); S.stand(S.who('old'), K, ...gate(20, 38, N, 0, 1.4), sea(N), 'clouds', {low: 'taichi', easy: 0}); dogs('brisk', go(N, [21, 9], [21, 45]), 1, 2, {start: .6}); stairs(21, 49, N, S.who('grown', {grip: G1}), 'phone', {v: .4}, [PHONE]); { S.talks.push(step(21, 56, Z, S.who('grown', {grip: G1}), 'sitCup', -.29, {v: .3, talks: 1}, [CUP])); step(21, 56, Z, S.who('grown'), 'knees', .30, {v: .1}); }
  // 22nd to 24th: the first hoop
  S.pair(S.who('grown'), S.who('grown'), 'stroll', go(N, [22, -30], [22, 44], T5), {start: .4}); hoopScene(S, K, S.door(S.ave(22) + 40, Z), S.who('kid')); step(22, 58, Z, S.who('grown', {grip: G1}), 'sitCup', 0, {v: .5, gaze: .5}, [MUG]); dogs('stroll', go(Z, [23, 12], [23, 52]), 0, 3, {start: .8}); man(23, 39, N, 'cup', [MUG]); S.walk(S.who('run'), 'jog', go(N, [23, 60], [24, 22]), {start: .1}); cart(go(Z, [23, 66], [24, 32]), CART, {start: .55});
  // 24th to 26th
  S.sit(S.who('grown', {grip: G1}), K, ...gate(24, 26, N, .3, .7), [.35, -1], 'phone', 0, {}, [PHONE]); { const q = step(24, 50, Z, S.who('grown'), 'thighs', 0, {v: .8, talks: 1}); S.talks.push(q); S.stand(S.who('grown'), K, S.ave(24) + 51.4, -9.6, [-.35, -1], 'crossed', {roam: .3}); } S.walk(S.who('grown', {extra: ['pack', 'coal']}), 'brisk', go(Z, [25, 9], [25, 53]), {start: .5}); { water(25, 40, N, S.who('grown')); const [a, d] = gate(25, 40, N, -1.1, 1.3); S.dogAt(K, a, d, [.7, -.8], dogSit, 0, 3, {joy: .8}); }
  // 26th to 28th: the band in the garage at the corner of 27th (known.js), two who listen
  surfer(go(Z, [26, -36], [26, 36]), 0, {start: .5}); S.pair(S.who('old'), S.who('old'), 'old', go(N, [26, -14], [26, 36], {turn: .45}), {start: .3, apart: .27}); { const q = step(26, 50, N, S.who('grown', {grip: GB}), 'guitar', 0, {beat: null, talks: 1}, [GUITAR2]); S.talks.push(q); S.stand(S.who('grown'), K, S.ave(26) + 51.7, 9.9, [-.4, 1], 'pockets', {v: .4, roam: .3}); }
  { const a = S.ave(27), l = S.stand(S.who('grown', {grip: G1}), K, a + 7.0, 17.5, [.35, -1], 'cup', {tap: 1, roam: .2}, [CUP2]); S.stand(S.who('grown'), K, a + 8.2, 18.2, [.1, -1], 'crossed', {roam: .2}); S.talks.push(l); } S.walk(S.who('old'), 'old', go(Z, [27, -26], [27, 36]), {start: .7, stoop: .10, high: 'pockets'}); dogs('stroll', go(N, [27, 18], [27, 80]), 0, 1, {start: .35});
  S.sit(S.who('grown', {grip: G1}), K, ...gate(27, 50, Z, -.34, .75), [.4, 1], 'sitCup', 2, {v: .3}, [CUP]); S.sit(S.who('grown'), K, ...gate(27, 50, Z, .34, .75), [.4, 1], 'thighs', 3, {seat: .43, v: .8});
  // 28th to 30th
  S.pair(S.who('run'), S.who('run'), 'jog', go(N, [28, 16], [28, 87], {turn: .6}), {apart: .34, start: .2}); { const [a, d] = gate(28, 50, Z, 0, 1.6); S.stand(S.who('kid', {grip: GB}), K, a, d, [.2, 1], 'chalk', {low: 'crouch'}, [CHALK]); S.stand(S.who('grown'), K, a + .9, d + .1, [-.8, .3], 'hips', {v: .3}); } S.walk(S.who('grown', {grip: G1}), 'brisk', go(Z, [29, -24], [29, 34]), {high: 'bag', side: -1, props: [BAG2], start: .2}); bikeTalk(S, K, gate(29, 52, N, .2, 1.35), S.who('grown', {grip: GB}), S.who('grown'));
  /* From 30th on somebody has to be seen at every moment. Parked cars hide most of the sidewalk, so people are where the riding camera looks past them: at the corners, in front of driveways and on the front stairs (node src/folk/check.mjs --spots and --seen) */
  // 30th to 32nd: a walk home, two boys on the curb, two chairs in the evening sun
  S.withChild(S.who('grown'), S.who('kid'), 'stroll', go(N, [30, -16], [30, 18], T5), {start: .7}); dogs('stroll', go(Z, [30, -4], [30, 18]), 0, 2, {start: .5}); S.stand(S.who('grown'), K, ...spot(30, 23, Z, 9.7), sea(Z), 'crossed', {v: .6}); { const [a, d] = spot(30, 48, Z, 9.6); S.talk(S.who('kid', {tall: 1.14}), S.who('kid', {tall: 1.08}), K, a, d, {cups: 0, turn: .1, apart: .8}); } { const [a, d] = spot(30, 63, N, 10.7); S.stand(S.who('grown', {grip: GB}), K, a, d, [.35, -1], 'hose', {side: -1, reel: [.6, .05, -.8]}, [HOSE]); }
  S.walk(S.who('grown', {grip: G1}), 'brisk', go(Z, [31, 11], [31, 36]), {high: 'bag', side: -1, props: [BAG], start: .3}); S.stand(S.who('old'), K, ...spot(31, 5.6, N, 9.8), [.3, -1], 'back', {v: .5, kindly: 2, stoop: .05}); surfer(go(N, [31, 11], [31, 40]), 2, {start: .2, side: -1}); { const [a, d] = gate(31, 49, N, 0, .8); S.sit(S.who('grown', {grip: G1}), K, a - .5, d, [.75, -1], 'sitCup', 1, {v: .4}, [CUP2], 0x8b9a7c); S.sit(S.who('grown'), K, a + .55, d + .05, [.62, -1], 'back', 1, {v: .9, easy: .5}, [], 0xa5532f); S.talks.push(S.folk.people.at(-1)); } man(31, 52, Z, 'phone', [PHONE], 0, 2.3); stairs(32, 31, N, S.who('grown'));
  // 32nd to 34th: the open garage, a board on two trestles; a grandfather and his grandchild
  { const [a, d] = spot(32, 9, N, 9.6), p = S.stand(S.who('grown', {grip: G1}), K, a, d, [.6, -1], 'leash', {side: -1, v: .4}, [LEASH]); p.leash = S.dogAt(K, a - .8, d - .5, [-.5, -1], dogSit, 0, 1, {joy: .8}); } S.talk(S.who('grown'), S.who('old'), K, ...spot(32, 8, Z, 9.7), {cups: 1, turn: .3}); S.stand(S.who('grown', {grip: G1}), K, ...spot(32, 2.6, Z, 9.8), [-.2, 1], 'phone', {v: .4}, [PHONE]);
  { const [a, d] = gate(32, 50, Z, 0, 1.5); S.talks.push(S.sit(S.who('old', {grip: G1}), K, a - .5, d, [.5, 1], 'sitCup', 0, {v: .3, talks: 1}, [CUP])); S.sit(S.who('kid', {tall: 1.0}), K, a + .5, d + .05, [.2, 1], 'thighs', 1, {v: .4, tap: .5}, [], 0x3f6b70); } workshop(S, K, S.door(S.ave(32) + 65, N), S.who('grown', {grip: GB}), 'board', 3); S.pair(S.who('grown'), S.who('grown'), 'stroll', go(N, [32, 74], [33, 15], T5), {start: .55});
  surfer(go(Z, [33, -5], [33, 20]), 0, {start: .4}); stairs(32, 45, N, S.who('old'), 'crossed'); man(33, 51, Z, 'cup', [CUP], 0, 2.2); man(33, 22, N, 'pockets', [], 0, 1.3, {kindly: 2}); bikeTalk(S, K, gate(33, 57, N, .1, 1.7), S.who('grown', {grip: GB}), S.who('grown')); stairs(33, 46, Z, S.who('grown')); S.stand(S.who('grown', {extra: ['bag', 'camel']}), K, ...spot(33, 67, N, 9.7), sea(N), 'pockets', {v: .2, kindly: 2});
  // 34th to Sunset: the wave of chalk lies on the right (known.js), so the others are across the street
  dogs('stroll', go(Z, [34, -4], [34, 21]), 1, 0, {start: .75}); S.walk(S.who('grown', {extra: ['bag', 'camel']}), 'brisk', go(Z, [35, -5], [35, 14]), {start: .3}); S.pair(S.who('grown'), S.who('grown'), 'stroll', go(N, [35, 8.4], [35, 31], T5), {start: .6}); water(35, 37, N, S.who('grown'));
  { const [a, d] = gate(35, 51, Z, .2, 1.9), p = S.stand(S.who('old', {grip: G1}), K, a, d, [.25, 1], 'leash', {side: -1, stoop: .08}, [LEASH]); p.leash = S.dogAt(K, a - .75, d + .55, [.3, 1], dogSit, 1, 0); } S.stand(S.who('grown'), K, ...spot(35, 63.5, N, 9.6), sea(N), 'pockets', {v: .6}); S.walk(S.who('grown', {grip: G1}), 'brisk', go(N, [36, 1], [36, 27]), {high: 'bag', side: 1, props: [BAG2], start: .1}); S.stand(S.who('grown', {grip: G1}), K, ...spot(36, 9, Z, 9.7), sea(Z), 'cup', {v: .7}, [MUG]);
  S.walk(S.who('run'), 'jog', go(Z, [36, 13], [37, -12]), {start: .55}); S.walk(S.who('old'), 'old', go(N, [36, 58], [37, -13]), {high: 'pockets', start: .2, stoop: .10});
  // under the pines of Sunset Boulevard: a small group on each side draws clouds in the air
  for (const [m, d, kind] of [[17.4, 16.2, 'old'], [19.6, 18.1, 'grown'], [21.6, 15.6, 'grown'], [-27.5, -15.4, 'old'], [-25.4, -17.3, 'grown']]) S.stand(S.who(kind), K, SUNSET + m, d, sea(Math.sign(d)), 'clouds', {low: 'taichi', easy: 0, o: Math.sign(d) * 1.5 + m * .012, kindly: 0});
  // Sunset to 40th: more boards now
  S.walk(S.who('old', {grip: G1}), 'old', go(N, [37, 2], [37, 24]), {high: 'bag', side: -1, props: [BAG2], stoop: .12}); dogs('stroll', go(Z, [37, -3], [37, 24]), 0, 3, {start: .8}); water(37, 53, N, S.who('grown')); S.stand(S.who('grown', {grip: G1}), K, ...spot(37, 53, Z, 9.7), sea(Z), 'phone', {v: .3}, [PHONE]); S.pair(S.who('surf', {grip: GB}), S.who('surf', {grip: G1}), 'beach', go(N, [37, 60], [38, 24], T5), {start: .45, apart: .37, a: {high: 'boardUp', props: [BOARDS[1]]}, b: {high: 'board', side: 1, props: [BOARDS[3]]}});
  S.walk(S.who('grown', {extra: ['pack', 'coal']}), 'brisk', go(Z, [38, -14], [38, 14]), {start: .3}); hoopScene(S, K, S.door(S.ave(38) + 46, Z), S.who('kid', {tall: 1.12})); stairs(38, 41, N, S.who('grown', {grip: G1}), 'cup', {}, [MUG]); stairs(40, 37, N, S.who('grown')); stairs(40, 60, N, S.who('old')); curb(38, 68, N, [S.who('grown', {grip: G1}), S.who('grown')], [{v: .3}, {v: .7}], [[], []]); S.withChild(S.who('grown'), S.who('kid'), 'stroll', go(N, [38, 27], [38, 62], T5), {start: .4});
  S.talk(S.who('grown'), S.who('grown'), K, ...spot(39, 7, Z, 9.7), {cups: 2, turn: .3}); S.stand(S.who('grown', {grip: G1}), K, ...spot(39, 9.5, N, 9.6), [.4, -1], 'phone', {v: .3, kindly: 2}, [PHONE]); man(39, 38, Z, 'cup', [CUP], 0, 2.2); workshop(S, K, S.door(S.ave(39) + 61, Z), S.who('grown', {grip: GB}), 'bike', 8); cart(go(N, [39, 16], [39, 56]), CART2, {start: .3}); S.stand(S.who('surf'), K, ...spot(39, 63.5, N, 10.4), [.5, -1], 'hips', {v: .4, kindly: 2});
  // 40th to 43rd
  surfer(go(Z, [40, -4], [40, 15]), 0, {start: .4}); S.stand(S.who('grown', {grip: G1}), K, ...spot(40, 11, N, 9.7), [.7, -1], 'phone', {v: .5}, [PHONE]); { const [a, d] = gate(40, 49, N, 0, .8); S.sit(S.who('old'), K, a, d, [.5, -1], 'thighs', 0, {v: .4}); S.dogAt(K, a + .75, d - .3, [.4, -1], dogSit, 1, 1); } { const [a, d] = gate(40, 48, Z, 0, 1.9); S.stand(S.who('kid', {grip: GB}), K, a, d, [.2, 1], 'chalk', {low: 'crouch'}, [CHALK]); S.stand(S.who('grown'), K, a + .9, d + .1, [-.8, .3], 'hips', {v: .3}); } { const [a, d] = gate(40, 72, N, 0, 1.6); S.stand(S.who('grown', {extra: ['pack', 'olive']}), K, a, d, [.4, -1], 'crossed', {v: .2, kindly: 2}); }
  S.pair(S.who('grown'), S.who('grown'), 'stroll', go(N, [41, 13], [41, 39], T5), {start: .2}); S.walk(S.who('old'), 'old', go(Z, [41, 13], [41, 34]), {start: .7, stoop: .10, high: 'pockets'}); S.stand(S.who('grown'), K, ...spot(41, -10, N, 9.6), [.6, -1], 'crossed', {v: .5}); S.talk(S.who('grown'), S.who('grown'), K, ...gate(41, 44, N), {cups: 2, turn: -.4}); rinseAt(S, K, gate(41, 57, Z, 0, 1.5), S.who('surf', {grip: G1})); dogs('stroll', go(Z, [42, -8], [42, 14]), 0, 0, {start: .5});
  surfer(go(N, [42, -30], [42, 19]), 4, {start: .1}); S.stand(S.who('grown'), K, ...spot(42, 41.5, N, 9.7), sea(N), 'pockets', {v: .8}); S.stand(S.who('old'), K, ...spot(42, 17.4, N, 9.7), sea(N), 'belly', {v: .4, kindly: 2}); man(42, 50, N, 'cup', [CUP2], 0, 1.3); S.stand(S.who('grown', {extra: ['pack', 'navy']}), K, ...spot(42, 11.6, Z, 9.7), [.5, 1], 'hips', {v: .3}); S.talk(S.who('surf'), S.who('grown'), K, A43 - 8.6, -9.6, {cups: 0, turn: .2}); S.stand(S.who('grown', {grip: G1}), K, A43 - 8.2, 9.9, [.8, -.6], 'phone', {}, [PHONE]);

  /* === who crosses Kirkham ahead of the rider (cross.js). e: -1 on the crosswalk east of the avenue, 1 west of it; from: 1 from the north === */
  let nth = 0; const over = (n, e, from, ...who) => { if (!LIGHT || has('street') && nth++ % 2 === 0) folk.crossings.push(new Crossing(folk, world, S.ave(n) + e * 8.4, from, who)); }, surf = (k, high = 'board', o = {}) => ({spec: S.who('surf', {grip: high === 'boardUp' ? GB : G1}), gait: 'beach', high, props: [BOARDS[k]], ...(high === 'board' ? {side: 1} : {}), ...o});
  over(31, 1, 1, {spec: S.who('grown', {extra: ['pack', 'olive']}), gait: 'stroll'}); over(34, -1, 1, surf(1, 'boardUp')); over(35, -1, 1, {spec: S.who('grown'), aside: -.33}, {spec: S.who('grown'), aside: .33}); over(37, -1, 1, surf(3)); over(39, -1, -1, {spec: S.who('grown', {grip: G1}), gait: 'brisk', high: 'bag', side: -1, props: [BAG]}); over(41, .92, 1, surf(0, 'board', {aside: -.45}), surf(4, 'boardUp', {aside: .40})); over(43, -1, 1, {spec: S.who('grown')});

  /* === 43rd Avenue, over to Judah. u = meters north of Kirkham, v to the east === */
  { const V = 8.7; S.walk(S.who('surf', {grip: G1}), 'beach', path(A4, [[24, V], [72, V]]), {high: 'board', side: 1, props: [BOARDS[4]], start: .3}); S.dogWalker(S.who('grown', {grip: G1}), 'brisk', path(A4, [[147, V], [165, V - .1], [169, V - .5], [188, V - .5]]), 1, 0, {start: .2}); S.stand(S.who('grown'), A4, 75.5, V + .9, [.5, -.8], 'pockets', {v: .3, kindly: 2}); S.talk(S.who('grown'), S.who('old'), A4, 109, V + .8, {cups: 2, turn: .8}); S.walk(S.who('grown', {extra: ['bag', 'olive']}), 'brisk', path(A4, [[107, V - .1], [126, V - .1]]), {start: .6}); S.pair(S.who('grown'), S.who('grown'), 'stroll', path(A4, [[30, -V], [96, -V]], {turn: .5}), {start: .7}); S.stand(S.who('grown'), A4, 145, -(V + .9), [-.3, 1], 'pockets', {v: .4}); S.walk(S.who('kid'), 'child', path(A4, [[150, -V], [186, -V]]), {start: .4}); }

  /* === Judah, shops and the train. d counts from its middle === */
  judah(S, Ju, {G1, GB, sea, out});

  /* === the top of the dune: they stand still, hands in their pockets === */
  for (const [a, d, kind, high, o, to] of [[1561, 209.3, 'grown', 'belly', {v: .3}, [1, .1]], [1566.5, 221.6, 'grown', 'pockets', {v: .7}, [1, -.15]], [1567.4, 222.2, 'grown', 'crossed', {v: .2}, [1, -.2]], [1571, 206.2, 'old', 'pockets', {v: .5, stoop: .06}, [1, .05]]]) S.stand(S.who(kind), Ju, a, d - JUDAH, to, high, o);
  { const p = S.stand(S.who('grown', {grip: G1}), Ju, 1580.2, 220.6 - JUDAH, [1, -.2], 'leash', {side: -1}, [LEASH]); p.leash = S.dogAt(Ju, 1581.1, 219.9 - JUDAH, [1, .1], dogSit, 0, 2); }

  folk.must = true; known(S, folk, world); folk.zone = 'street'; birds(S, folk, world); folk.talks = S.talks; folk.barkers = folk.beasts.filter(b => b.barks); folk.brooms = [folk.who.sweeper.person]; makeMoments(folk, world, S); folk.zone = 'street'; folk.must = false;
  /* === 17th to 30th once more: whoever is seen past the parked cars, and five who cross. They are made last, so that everybody above keeps his clothes === */
  S.stand(S.who('grown'), K, ...spot(16, 14, N, 9.8), [-.5, -1], 'hips', {v: .3, kindly: 2}); S.talk(S.who('grown'), S.who('grown'), K, ...spot(17, 11, N, 9.8), {cups: 1, turn: .3}); stairs(17, 53, N, S.who('old')); { const [a, d] = spot(17, 86, N, 9.7), p = S.stand(S.who('grown', {grip: G1}), K, a, d, [.6, -1], 'leash', {side: -1, v: .4, kindly: 2}, [LEASH]); p.leash = S.dogAt(K, a - .8, d - .4, [.3, -1], dogSit, 0, 3, {joy: .8}); }
  S.stand(S.who('grown', {grip: G1}), K, ...spot(18, 12, Z, 9.7), sea(Z), 'cup', {v: .5, kindly: 2}, [MUG]); S.stand(S.who('grown', {grip: G1}), K, ...spot(19, 62, N, 9.8), [.5, -1], 'phone', {v: .4}, [PHONE]); S.talk(S.who('old'), S.who('grown'), K, ...spot(20, -13, N, 9.8), {cups: 2, turn: .2}); S.stand(S.who('old'), K, ...spot(20, 12, N, 9.8), [.4, -1], 'back', {v: .5, kindly: 2, stoop: .06}); water(20, 45, N, S.who('grown'));
  S.stand(S.who('grown', {extra: ['bag', 'olive']}), K, ...spot(21, 11.5, Z, 9.7), sea(Z), 'pockets', {v: .3}); S.stand(S.who('old', {grip: G1}), K, ...spot(22, 11, Z, 9.7), [.7, 1], 'bag', {side: -1, stoop: .10}, [BAG2]); S.stand(S.who('grown'), K, ...spot(22, 62, N, 9.8), sea(N), 'crossed', {v: .6, kindly: 2}); S.talk(S.who('grown'), S.who('surf'), K, ...spot(23, -12.5, N, 9.8), {cups: 1, turn: .4}); curb(23, 60, N, [S.who('kid', {tall: 1.12}), S.who('kid', {tall: 1.05})]);
  stairs(24, 35, N, S.who('grown')); bikeTalk(S, K, gate(24, 74, N, .1, 1.7), S.who('grown', {grip: GB}), S.who('grown')); { const [a, d] = spot(25, 11, N, 9.7), p = S.stand(S.who('old', {grip: G1}), K, a, d, [.5, -1], 'leash', {side: 1, v: .6}, [LEASH]); p.leash = S.dogAt(K, a + .8, d - .4, [.2, -1], dogSit, 1, 1, {joy: .6}); } S.stand(S.who('grown'), K, ...spot(25, 65, N, 9.8), sea(N), 'pockets', {v: .8, kindly: 2}); S.stand(S.who('grown', {grip: G1}), K, ...spot(26, 12, N, 9.7), [.8, -1], 'cup', {v: .2, kindly: 2}, [CUP]);
  S.talk(S.who('grown'), S.who('grown'), K, ...spot(27, 70, N, 9.8), {cups: 0, turn: -.2}); S.stand(S.who('old', {grip: G1}), K, ...spot(28, 12, N, 9.7), [.6, -1], 'bag', {side: 1, kindly: 2}, [BAG]); stairs(28, 41, N, S.who('grown')); S.stand(S.who('grown', {grip: G1}), K, ...spot(28, 72, N, 11.6), sea(N), 'phone', {v: .7}, [PHONE]); S.stand(S.who('grown', {extra: ['pack', 'coal']}), K, ...spot(29, 12, N, 9.7), [.7, -1], 'pockets', {v: .4, kindly: 2});
  over(17, -1, 1, {spec: S.who('grown', {extra: ['bag', 'camel']}), gait: 'brisk'}); over(18, 1, 1, {spec: S.who('grown', {grip: G1}), gait: 'brisk', high: 'bag', side: -1, props: [BAG2]}); over(21, -1, 1, {spec: S.who('grown'), aside: -.33}, {spec: S.who('grown'), aside: .33}); over(23, 1, 1, surf(2)); over(25, -1, 1, {spec: S.who('grown', {extra: ['pack', 'navy']}), gait: 'stroll'}); over(28, -1, 1, {spec: S.who('grown'), aside: -.30}, {spec: S.who('kid', {tall: 1.1}), aside: .35});
  // the two long stairs: somebody on the low wall of the Oakhurst landing, two who look over the whole Sunset from the top of the Garden Steps
  S.stand(S.who('grown'), H, 1402.4, 2.40, [.62, 1], 'hug', {low: 'sit', seat: .27, v: .4, kindly: 1}); S.stand(S.who('grown', {grip: G1}), H, 2711.0, 2.95, [1, -.10], 'cup', {v: .3, kindly: 2}, [CUP2]); S.stand(S.who('grown'), H, 2711.5, 3.65, [1, -.18], 'crossed', {v: .7});
  // somebody who comes home by bike; traffic.js says where
  folk.must = true; { const B = BIKES.city, more = {bike: B.reach, far: 250, gone: true}, person = folk.add(S.who('grown', {grip: GB, extra: ['pack', 'olive']}), {low: 'ride', high: 'bars', kindly: 2, ...more}), b = folk.beast([bike('city', 0xb5532f)], B.rest, ridePose, {turned: 0, crank: 0, steer: 0, lean: 0, seesRider: false, flat: [.24, 1.05, .50], ...more, bike: B}); b.gone = true; folk.cyclist = {person, bike: b}; }
  folk.must = false; folk.zone = 'park'; const trail = has('park') ? settlePark(S, folk, world) : null; folk.zone = 'street'; more(S, folk, world, {over, surf, G1, GB, sea}); folk.friday = settleFriday(S, folk, world, trail); upTheHill(S, {G1, GB, sea}); behindTheCars(S, {G1});   /* the trail through the park (park.js); after everybody else, so that the street keeps its clothes */
}

/* ---- nobody rides through an empty street: who else is out where the parked cars leave a view (node src/folk/check.mjs --fill proposes the places). They come last, so that everybody above keeps his clothes ---- */
function more(S, folk, world, {over, surf, G1, GB, sea}) {
  const {kirkham: K, judah: Ju, ave43: A4} = S.road, at = (spec, road, u, v, to, high, o = {}, props = []) => S.stand(spec, road, u, v, to, high, {kindly: 2, ...o}, props), talk = p => { S.talks.push(p); return p; };
  // across from the wave of chalk: one takes a picture of it, an old man looks it over
  at(S.who('grown', {grip: G1}), K, 109.2, -8.9, [.12, 1], 'phone', {v: .4}, [PHONE]); talk(at(S.who('grown'), K, 110.1, -9.2, [-.15, 1], 'crossed', {v: .7, talks: 1, roam: .3})); at(S.who('old'), K, 160.4, -8.9, [-.25, 1], 'back', {v: .3, stoop: .06});
  // two with skateboards who have seen him from far off
  at(S.who('kid', {tall: 1.18, grip: G1}), K, 28.2, -8.8, [-1, .35], 'bag', {side: -1, v: .3}, [SKATE]); at(S.who('kid', {tall: 1.12}), K, 29.2, -9.3, [-1, .5], 'hips', {v: .8}); at(S.who('grown', {grip: G1, top: ['tee', 'mustard'], hat: ['beanie', 'teal']}), A4, 166.7, 9.5, [-1, -.35], 'bag', {side: -1, v: .6}, [SKATE]);
  // 31st and 32nd Avenue: a cup at the corner, a grandfather whose grandchild sits on the sidewalk beside him (at the curb it had its feet under a parked car)
  at(S.who('grown', {grip: G1}), K, -138.3, 8.9, [-.45, -1], 'cup', {v: .3}, [CUP2]); talk(at(S.who('old'), K, -82.4, 9.1, [-.3, -1], 'back', {v: .4, stoop: .05, talks: 1})); at(S.who('kid'), K, -83.6, 9.0, [-.2, -1], 'knees', {low: 'sit', seat: .02, v: .6});
  // the corners of 35th, of Sunset Boulevard, of 37th, 38th, 39th, 41st and 42nd
  at(S.who('grown', {grip: G1}), K, 199.3, 8.9, [-.7, -1], 'cup', {v: .2}, [CUP]); at(S.who('run'), K, 341.7, 8.6, [-.35, -1], 'hips', {v: .5}); at(S.who('grown', {grip: G1}), K, 353.6, 8.7, [-.3, -1], 'bag', {side: 1, v: .3}, [BAG2]); at(S.who('surf', {grip: G1}), K, 482.8, 8.7, [-.5, -1], 'board', {side: 1, v: .4}, [BOARDS[2]]);
  { const p = at(S.who('old', {grip: G1}), K, 388.3, 8.7, [-.4, -1], 'leash', {side: 1, v: .5}, [LEASH]); p.leash = S.dogAt(K, 387.5, 8.3, [-.7, -1], dogSit, 1, 1, {joy: .7}); } at(S.who('grown'), K, 577.3, 8.8, [.75, -1], 'crossed', {v: .5}); at(S.who('surf', {grip: G1}), K, 907.3, 8.7, [-.5, -1], 'board', {side: 1, v: .7}, [BOARDS[3]]);
  bikeTalk(S, K, [766.1, 9.5], S.who('grown', {grip: GB}), S.who('old')); S.talk(S.who('old'), S.who('grown'), K, 862.3, 9.6, {cups: 1, turn: .3});
  // 43rd Avenue: a dog who waits at the corner, a bag on the way home
  { const p = at(S.who('grown', {grip: G1}), A4, 8.6, -9.0, [-.5, 1], 'leash', {side: -1, v: .4}, [LEASH]); p.leash = S.dogAt(A4, 7.8, -8.4, [-.3, 1], dogSit, 0, 0, {joy: .8}); } at(S.who('old', {grip: G1}), A4, 86.6, 8.9, [-.8, -.6], 'bag', {side: 1, stoop: .10, v: .6}, [BAG]);
  // Judah: a board that wants to cross, a call, two before the hall, one who comes from the water
  at(S.who('surf', {grip: G1}), Ju, 954.4, 9.7, [-.7, -1], 'board', {side: -1, v: .3}, [BOARDS[4]]); at(S.who('grown', {grip: G1}), Ju, 1050.4, 9.8, [-.4, -1], 'phone', {v: .5}, [PHONE]); S.talk(S.who('grown'), S.who('grown'), Ju, 1079, -9.8, {cups: 1, turn: -.2}); S.talk(S.who('grown'), S.who('grown'), Ju, 1244.1, 9.9, {cups: 0, turn: .25});
  at(S.who('grown', {grip: G1}), Ju, 1345.9, 9.9, [-1, .1], 'cup', {v: .7}, [MUG]); at(S.who('grown', {extra: ['bag', 'olive']}), Ju, 1376.2, -9.8, [-.6, 1], 'pockets', {v: .4}); at(S.who('surf', {grip: G1}), Ju, 1470.7, 10.9, [-.7, -1], 'board', {side: 1, v: .6}, [BOARDS[1]]);
  S.talk(S.who('grown'), S.who('surf'), Ju, 1384.6, 10.7, {cups: 1, turn: .2});
  // beside the path over the dune somebody sits in the sand, further on two more: the sea is before them. On the beach below the log two people walk home along the water, far off and dark against it
  S.pair(S.who('grown'), S.who('grown'), 'beach', path(Ju, [[1701, -58], [1699.5, -20], [1699.5, 24], [1702, 62]], {turn: .5, soft: 6}), {start: .30, apart: .32, kindly: 0}); at(S.who('grown'), Ju, 1605.5, 6.4, [1, -.1], 'hug', {low: 'sit', seat: .11, v: .4}); { const p = at(S.who('grown'), Ju, 1631.0, .9, [1, .12], 'hug', {low: 'sit', seat: .11, v: .2, talks: 1, gaze: -.25}); at(S.who('grown'), Ju, 1631.3, 1.75, [1, -.10], 'knees', {low: 'sit', seat: .11, v: .7, gaze: .2}); S.talks.push(p); }
  over(32, -1, -1, {spec: S.who('grown', {grip: G1}), gait: 'brisk', high: 'bag', side: -1, props: [BAG]}); over(36, -1, -1, surf(2)); over(40, -1, 1, {spec: S.who('grown'), aside: -.30}, {spec: S.who('kid', {tall: 1.05}), aside: .35});
}

/* ---- the hill once more: from Clarendon to 16th Avenue somebody at every other corner, always in a gap between the parked cars. Last of all, so that everybody else keeps his clothes ---- */
function upTheHill(S, {G1, GB, sea}) {
  const H = S.road.hill, half = s => S.world.skate.half[round(s)], h = (s, side, out = 1.56) => side * (half(s) + out), at = (spec, s, side, to, high, o = {}, props = [], out) => S.stand(spec, H, s, h(s, side, out), to, high, {kindly: 2, ...o}, props), up = (a, b, side, o, out = 1.9) => path(H, Array.from({length: Math.ceil((b - a) / 6) + 1}, (_, i) => { const s = min(b, a + i * 6); return [s, h(s, side, out)]; }), {turn: .5, soft: .1, ...o});
  // Forest Knolls to the long stairs
  at(S.who('grown', {grip: G1}), 532, 1, [-.6, -1], 'cup', {v: .4}, [CUP2]); S.pair(S.who('grown'), S.who('old'), 'stroll', up(713, 806, -1), {start: .5, apart: .30}); S.withChild(S.who('grown'), S.who('kid'), 'stroll', up(877, 933, 1), {start: .3}); at(S.who('old'), 1004, 1, sea(1), 'back', {v: .3, stoop: .05}); S.walk(S.who('old', {grip: G1}), 'old', up(1262, 1322, -1), {high: 'bag', side: -1, stoop: .10, start: .4, props: [BAG2]});
  // Warren Drive to 7th Avenue: apartment houses, people who come home
  S.pair(S.who('grown'), S.who('grown'), 'stroll', up(1509, 1566, 1), {start: .6, apart: .30}); at(S.who('grown', {grip: G1}), 1541, -1, [-.5, 1], 'phone', {v: .6}, [PHONE]); S.talk(S.who('grown'), S.who('old'), H, 1650, h(1650, -1), {cups: 1, turn: .3}); at(S.who('kid', {tall: 1.15, grip: G1}), 1675, 1, [-1, -.35], 'bag', {side: -1, v: .3}, [SKATE]); S.walk(S.who('grown', {grip: G1}), 'brisk', up(1703, 1771, 1, {}, 2.9), {high: 'bag', side: 1, start: .2, props: [BAG]});
  // the light at 7th: two wait to cross
  at(S.who('grown', {grip: G1}), 1806.7, 1, [1, .12], 'bag', {side: -1, v: .5}, [BAG2], 2.1); at(S.who('grown'), 1805.7, 1, [1, -.18], 'pockets', {v: .7}, [], 2.9);
  // 8th to 12th Avenue
  { const p = at(S.who('old', {grip: G1}), 1857, -1, [-.5, 1], 'leash', {side: -1, v: .5}, [LEASH]); p.leash = S.dogAt(H, 1856.2, h(1856.2, -1, 1.2), [-.6, 1], dogSit, 1, 2, {joy: .7}); } S.talk(S.who('grown'), S.who('grown'), H, 1965, h(1965, 1), {cups: 2, turn: .25}); S.sit(S.who('old', {grip: G1}), H, 2036, h(2036, -1, 2.9), [-.4, 1], 'sitCup', 2, {v: .3}, [CUP]); at(S.who('kid', {tall: 1.18, grip: G1}), 2174, 1, [-1, -.4], 'bag', {side: -1, v: .6}, [SKATE]); at(S.who('kid', {tall: 1.08}), 2175.1, 1, [-1, -.6], 'hips', {v: .2});
  S.pair(S.who('grown'), S.who('grown'), 'stroll', up(2223, 2297, 1), {start: .3, apart: .31}); at(S.who('surf', {grip: G1}), 2304, -1, [-.5, 1], 'board', {side: 1, v: .5}, [BOARDS[1]]);
  // 12th to 16th: the last hill, the sea behind it
  S.talk(S.who('grown'), S.who('surf'), H, 2402, h(2402, -1), {cups: 1, turn: -.3}); at(S.who('grown', {grip: G1}), 2491, 1, [.8, -1], 'cup', {v: .2}, [CUP]); { const p = at(S.who('grown', {grip: G1}), 2534, 1, [-.6, -1], 'leash', {side: -1, v: .4}, [LEASH]); p.leash = S.dogAt(H, 2534.9, h(2534.9, 1, 1.15), [-.3, -1], dogSit, 0, 0, {joy: .8}); }
  at(S.who('kid'), 2648.6, 1, [.45, -1], 'knees', {low: 'sit', seat: .16, v: .6}, [], .27); at(S.who('grown'), 2649.5, 1, [.35, -1], 'thighs', {low: 'sit', seat: .16, v: .3}, [], .27);
}
/* === where one saw nobody for 15 meters and more, because parked cars stood in between (check.mjs --fill finds such places and says from where somebody would be seen). Counted after everybody else, so nobody changes clothes === */
function behindTheCars(S, {G1}) {
  const K = S.road.kirkham, at = (spec, u, v, to, high, o = {}, props = []) => S.stand(spec, K, u, v, to, high, {kindly: 2, ...o}, props);
  at(S.who('kid', {tall: 1.16, grip: G1}), -1555.4, -8.6, [-1, .45], 'bag', {side: -1, v: .4}, [SKATE]); at(S.who('grown'), -1553.6, 8.9, [-.7, -1], 'hips', {v: .3}); { const p = at(S.who('grown', {grip: G1}), -1385.9, 8.9, [-.6, -1], 'leash', {side: 1, v: .5}, [LEASH]); p.leash = S.dogAt(K, -1386.8, 8.4, [-.8, -1], dogSit, 1, 2, {joy: .8}); }
  S.talk(S.who('old'), S.who('grown'), K, -1319.2, 9.0, {cups: 1, turn: .25}); at(S.who('run'), -1172.9, 8.8, [-.5, -1], 'hips', {v: .6}); at(S.who('grown', {grip: G1}), -1078.4, 8.8, [-.5, -1], 'cup', {v: .3}, [CUP2]); at(S.who('grown'), -605.8, 8.8, [-.8, -1], 'pockets', {v: .7});
  at(S.who('surf', {grip: G1}), -533.8, -8.8, [-.6, 1], 'board', {side: -1, v: .4}, [BOARDS[2]]); at(S.who('old'), -488.8, 8.9, [-.6, -1], 'back', {v: .3, stoop: .05}); at(S.who('grown', {grip: G1}), -350.8, -8.8, [-.5, 1], 'phone', {v: .4}, [PHONE]); at(S.who('grown', {grip: G1}), 304.6, 8.6, [-1, -.4], 'bag', {side: -1, v: .6}, [BAG2]); at(S.who('grown'), 907.8, -8.9, [-.6, 1], 'crossed', {v: .3});
}

/* ---- scenes with more than one thing ---- */
/** a child at a hoop that stands in the driveway: three bounces, a look, a throw */
function hoopScene(S, road, door, kid) {
  const {a, side, deep} = door, [x, z] = road.to(a, side * (deep - 1.55)), [kx, kz] = road.to(a, side * (deep - 4.55)), th = road.th(a) + atan2(-side, 0), y = road.ground(x, z), high = 2.35, s = new Solid().world(x, y + high, z, th); hoop(s, high); S.folk.still(s, x, z, 170);
  const p = S.folk.add(kid, {low: 'stand', high: 'hoop', hoop: [0, high + y - road.ground(kx, kz), 3.0 - .42], easy: .4}, [BALL]); S.folk.place(p, kx, kz, th + PI, road.ground); return p;
}
/** somebody with a bike, and somebody who stopped to talk */
export function bikeTalk(S, road, [a, d], rider, friend) {
  const [x, z] = road.to(a, d), th = road.th(a) - .2, u = .55, up = atan2(road.ground(x + sin(th) * u, z - cos(th) * u) - road.ground(x - sin(th) * u, z + cos(th) * u), 2 * u), s = new Solid().world(x, road.ground(x, z), z, th).at(0, 0, 0, 0, -up, .05).copy(CITY); S.folk.still(s, x, z, 150);   // both wheels on the ground, also on a slope
  S.stand(rider, road, a - .06, d - .46, [1, -.12], 'holds', {hands: [-.20, 1.06, .38, -.44, .95, -.14], side: 1, roam: .5}); const q = S.stand(friend, road, a + 1.35, d - .25, [-1, -.1], 'talk', {talks: 1, roam: .25}); S.talks.push(q); return q;
}
/** rinsing off after the last wave: a jug of water, the board against the wall */
function rinseAt(S, road, [a, d], who) {
  S.stand(who, road, a, d, [.35, -Math.sign(d)], 'rinse', {}, [JUG]); lean(S, road, a + 1.0, d + Math.sign(d) * 1.25, [0, -Math.sign(d)], BOARDS[2]);
}
/** an open garage with somebody at work in front of it. what: 'board' = sanding a surfboard on two trestles, 'bike' = a bike on a stand */
function workshop(S, road, door, who, what, seed = 1) {
  const {a, side, deep, l} = door, out = [0, -side], th = road.th(a) + atan2(-side, 0), [gx, gz] = road.to(a, side * deep), room = new Solid().world(gx, l.gy, gz, th); openGarage(room, min(2.7, l.w * .36), 0, seed); S.folk.still(room, gx, gz, 190);
  if (what === 'bike') { S.still(s => bikeStand(s, CITY2), road, a, side * (deep - 1.05), out, 140); const p = S.stand(who, road, a - .1, side * (deep - .38), out, 'holds', {hands: [.34, .92, .34, -.30, 1.02, .34], bent: .06, stoop: .16, gazeUp: -.34, kindly: 1}); p.each = (p, t) => { const k = t * 1.9; p.hands[0] = .34 + .10 * cos(k); p.hands[1] = .80 + .10 * sin(k); }; p.indoors = true; return p; }
  S.still(s => trestles(s, BOARDS[1]), road, a, side * (deep - 1.02), out, 150);
  // long strokes along the board, the body goes with them
  const p = S.stand(who, road, a, side * (deep - .52), out, 'holds', {hands: [.2, .985, .42, -.06, .985, .44], stoop: .24, bent: .05, gazeUp: -.30, kindly: 2}); p.each = (p, t) => { const k = sin(t * 2.3) * (.24 + .06 * sin(t * .31)); p.hands[0] = .15 + k; p.hands[3] = -.10 + k; p.twist = k * .9; p.sway = k * .16; }; p.indoors = true; return p;
}
/** a board that leans against a wall behind it. [du, dv]: away from the wall */
function lean(S, road, a, d, [du, dv], thing) { const [x, z] = road.to(a, d), s = new Solid().world(x, road.ground(x, z), z, road.th(a) + atan2(dv, du)).at(0, .84, .02, 0, -PI / 2 + .16, 0).copy(new Solid().at(0, 0, 0, 0, 0, PI / 2).copy(thing)); S.folk.still(s, x, z, 130); }
export const LEASH = line(J.A, J.B, .16, .0055, 0x3c5f8f), CHALK = chalk(), CITY = bike('city', 0x3f6b70), CITY2 = bike('city', 0x9a4a3a);

/* ---- Judah Street, block by block. The benches, stools and chairs are those of the shops (src/judah/inside.js, OUT) ---- */
function judah(S, Ju, {G1, GB, sea}) {
  const A = n => S.ave(n), way = (s, a, b, o) => path(Ju, along(Ju, s, a, b), {turn: .32, ...o}), at = (n, m, s, v = 10.9) => [A(n) + m, s * v], street = s => [.12, -s], T5 = {turn: .5};
  const {land} = S.world, on = (d, up) => ({...Ju, ground: (x, z) => land.ground(westOf(x, z), JUDAH + d) + up}), deck = on(PARKLET.d0 - .3, .02), isle = on((ISLAND.d0 + ISLAND.d1) / 2, ISLAND.high), sit = (road, spec, a, d, to, high, o, props, seat) => S.sitOn(spec, road, a, d, to, high, o, props, seat), talk = p => { S.talks.push(p); return p; };
  // 43rd to 44th: the surf shop on the right, two at its board; the train stops at the corner
  S.sitOn(S.who('surf'), Ju, 966.95, 11.94, [.35, -1], 'thighs', {v: .4}); S.stand(S.who('surf', {grip: G1}), Ju, 971.6, 10.9, [-.9, .5], 'board', {side: 1, v: .3}, [BOARDS[3]]); { const q = S.stand(S.who('grown'), Ju, 970.3, 11.2, [1, -.25], 'pockets', {v: .6, roam: .3, talks: 1}); S.talks.push(q); }
  S.stand(S.who('grown', {extra: ['pack', 'navy']}), Ju, 953.2, -9.75, [-.5, 1], 'pockets', {v: .7}); S.stand(S.who('old', {grip: G1}), Ju, 955.0, -10.1, [-.35, 1], 'bag', {side: -1}, [BAG]); S.dogWalker(S.who('grown', {grip: G1}), 'stroll', way(-1, A(43) + 26, A(43) + 80), 0, 2, {start: .3}); S.walk(S.who('surf', {grip: G1}), 'beach', way(1, 1062, 1102), {high: 'board', side: 1, props: [BOARDS[0]], start: .65});
  // the island at 44th: two who wait for the train. They stand a step from the rider's lane, so the rules know them
  talk(S.stand(S.who('grown', {extra: ['pack', 'navy'], grip: G1}), isle, 1012.6, 3.66, [-1, .25], 'phone', {v: .4, kindly: 2, up: true}, [PHONE])); S.stand(S.who('old', {grip: G1}), isle, 1014.5, 3.74, [-.9, .5], 'bag', {side: -1, v: .6, kindly: 2, up: true}, [BAG]); S.world.skate.moving?.push({s: 4596.6 + 1013.6, side: 3.7, long: 1.3, wide: .30, high: 1.8, kind: 'person', at: 0});
  // 44th to 45th: breakfast at the corner, fruit, the laundromat
  S.sitOn(S.who('grown', {grip: G1}), Ju, 1058.6, 11.44, [.3, -1], 'sitCup', {v: .3}, [CUP]); S.sitOn(S.who('old'), Ju, 1059.4, 11.44, [.1, -1], 'thighs', {v: .6}); S.stand(S.who('old', {grip: G1}), Ju, 1088.0, 10.75, [-.2, 1], 'bag', {side: -1, stoop: .10}, [BAG2]); S.sitOn(S.who('grown', {grip: G1}), Ju, 1104.95, 11.24, [.1, -1], 'phone', {v: .3}, [PHONE]);
  S.walk(S.who('old', {grip: GB}), 'cart', way(-1, 1055, 1099), {high: 'cart', props: [CART2], stoop: .12, start: .2}); S.stand(S.who('grown', {grip: G1}), Ju, 1116.5, -11.0, [.4, 1], 'cup', {v: .4}, [MUG]); S.pair(S.who('grown'), S.who('grown'), 'stroll', way(1, 1124.2, 1141.6, T5), {apart: .27, start: .4}); S.sitOn(S.who('grown', {grip: G1}), Ju, 1118.4, 11.0, [.2, -1], 'sitCup', {v: .5}, [CUP]); S.dogAt(Ju, 1119.3, 10.3, [.2, -1], dogSit, 0, 3, {joy: .6});
  // 45th to 46th, the heart: cups in front of the coffee bar, a dog tied up, two at the art supplies, somebody at the bookshop's shelf, two before the pub, bread on a bench
  S.sitOn(S.who('grown', {grip: G1}), Ju, 1146.95, -11.38, [-.15, 1], 'sitCup', {v: .3}, [CUP], .46); S.talk(S.who('grown'), S.who('grown'), Ju, 1150.1, -10.55, {cups: 3, turn: .25}); { const q = S.stand(S.who('surf', {grip: G1}), Ju, 1150.6, -9.55, [-.1, -1], 'cup', {v: .8, talks: 1, roam: .3}, [CUP2]); S.talks.push(q); } S.dogAt(Ju, 1143.4, -10.5, [.7, 1], dogSit, 0, 1, {barks: true, joy: .9});
  S.stand(S.who('grown', {grip: G1}), Ju, 1164.4, -10.55, [.8, .7], 'phone', {}, [PHONE]); S.stand(S.who('grown', {extra: ['bag', 'camel']}), Ju, 1172.6, -10.45, [.1, -1], 'crossed', {v: .4, gazeUp: -.12}); S.talk(S.who('grown'), S.who('grown'), Ju, 1181.6, -11.0, {cups: 2, turn: -.3}); S.stand(S.who('grown', {grip: G1}), Ju, 1182.7, -11.75, [-.6, .8], 'cup', {v: .2}, [MUG]);
  // the parklet: a couple at one table, somebody who reads at the other, two on the bench at its west end
  const chair = {real: 0}; talk(sit(deck, S.who('grown', {grip: G1}), 1185.93, -8.40, [-1, .12], 'sitCup', {...chair, v: .3, talks: 1}, [CUP], .46)); sit(deck, S.who('grown'), 1184.77, -8.40, [1, .1], 'talk', {...chair, v: .7, roam: .2}, [], .46); sit(deck, S.who('grown', {grip: G1}), 1183.63, -8.40, [-1, .2], 'phone', {...chair, v: .5}, [PHONE], .46);
  talk(sit(deck, S.who('surf', {grip: G1}), 1187.16, -7.92, [-1, .1], 'sitCup', {...chair, v: .2, talks: 1}, [CUP2], .45)); sit(deck, S.who('grown'), 1187.16, -8.62, [-1, .3], 'back', {...chair, v: .8, easy: .5}, [], .45);
  // the garden beside the closed church: three at the long table, somebody waters the beds
  { const table = {...Ju, ground: () => land.ground(985, JUDAH + 15.6)}; talk(sit(table, S.who('grown', {grip: G1}), 984.3, 16.38, [.2, -1], 'sitCup', {v: .2, talks: 1}, [MUG], .46)); sit(table, S.who('old'), 985.4, 16.38, [-.25, -1], 'talk', {v: .6}, [], .46); sit(table, S.who('grown', {grip: G1, top: ['hoodie', 'sand']}), 985.9, 14.82, [-.3, 1], 'sitCup', {v: .4}, [CUP], .46); S.stand(S.who('old', {grip: GB}), Ju, 987.7, 16.7, [-.15, -1], 'hose', {side: -1, reel: [.9, .05, -.9]}, [HOSE]); }
  sit(Ju, S.who('grown', {grip: G1}), 1198.5, -10.0, [.35, 1], 'sitCup', {v: .6}, [CUP]);
  S.sitOn(S.who('old', {grip: G1}), Ju, 1202.7, -11.74, [.3, 1], 'sitCup', {v: .3}, [CUP]); S.sitOn(S.who('old'), Ju, 1203.45, -11.74, [.1, 1], 'thighs', {v: .5}); S.stand(S.who('kid', {grip: G1}), Ju, 1212.2, -10.6, [-.3, 1], 'cup', {v: .4}, [CUP2]); S.stand(S.who('grown'), Ju, 1213.1, -10.9, [-.5, .8], 'hips', {v: .7});
  S.dogWalker(S.who('grown', {grip: G1}), 'brisk', way(1, 1151, 1178), 1, 1, {start: .1}); S.withChild(S.who('grown'), S.who('kid'), 'stroll', way(1, 1193, 1208, T5), {start: .5, wide: .27}); S.stand(S.who('grown', {extra: ['pack', 'coal']}), Ju, 1220.6, -9.75, [-.5, 1], 'pockets', {v: .3}); S.stand(S.who('grown', {grip: G1}), Ju, 1223.0, 9.8, [.2, -1], 'phone', {}, [PHONE]);
  // 46th to 47th: the hall, the noodle house, the stop
  S.sitOn(S.who('grown', {grip: G1}), Ju, 1246.4, -11.54, [.35, 1], 'phone', {v: .3}, [PHONE]); S.stand(S.who('grown', {grip: G1}), Ju, 1238.1, -9.9, [-.6, 1], 'bag', {side: -1}, [BAG]); S.stand(S.who('old'), Ju, 1241.0, -9.6, [-.4, 1], 'pockets', {v: .5}); S.pair(S.who('old'), S.who('old'), 'old', way(1, 1312.6, 1331, {turn: .42}), {apart: .24}); S.stand(S.who('grown'), Ju, 1282.4, 10.7, [.5, -1], 'crossed', {v: .5});
  S.walk(S.who('surf'), 'beach', way(-1, 1258, 1311), {high: 'boardUp', props: [BOARDS[4]], start: .35}); 
  // the shelter: two on its bench, one who looks for the train; in front of it a van with its back open, a surfer who rinses off, the board against its side
  sit(Ju, S.who('old', {grip: G1}), 1305.1, 10.56, [.12, -1], 'thighs', {v: .4}, [], .475); talk(sit(Ju, S.who('grown', {grip: G1}), 1306.0, 10.56, [-.3, -1], 'phone', {v: .7}, [PHONE], .475)); S.stand(S.who('grown', {extra: ['pack', 'olive']}), Ju, 1302.0, 10.35, [-.9, -.5], 'pockets', {v: .2});
  { const a = 1296.3; S.still(van, Ju, a, 8.02, [1, 0], 200).flat = [1.12, 2.6, .8]; S.world.skate.moving?.push({s: 4596.6 + a, side: 8.02, long: 2.35, wide: .93, high: 1.96, row: 1, kind: 'car', at: 0}); S.stand(S.who('surf', {grip: G1}), Ju, a - 3.15, 9.45, [-.35, -1], 'rinse', {kindly: 1}, [JUG]); lean(S, Ju, a + .3, 9.22, [0, 1], BOARDS[4]); S.stand(S.who('surf'), Ju, a - 1.2, 9.75, [-.9, -.35], 'hips', {v: .3, roam: .3, kindly: 2}); }
  // 47th to 48th: the man with the broom (known.js), the van with its back open, the pub at the corner
  S.walk(S.who('run'), 'jog', way(-1, 1340, 1385), {start: .2}); S.stand(S.who('grown'), Ju, 1317.2, -9.8, [.8, .6], 'hips', {v: .3, kindly: 2}); S.talk(S.who('surf'), S.who('grown'), Ju, 1373.0, -9.75, {cups: 0, turn: .2}); S.stand(S.who('grown', {grip: G1}), Ju, 1387.6, -9.8, [.7, .6], 'cup', {v: .4}, [CUP]); S.sitOn(S.who('grown'), Ju, 1400.0, 11.14, [.35, -1], 'thighs', {v: .7}); S.sitOn(S.who('grown', {grip: G1}), Ju, 1400.75, 11.14, [.05, -1], 'sitCup', {v: .3}, [MUG]); S.talks.push(S.folk.people.at(-1)); S.dogAt(Ju, 1403.2, 10.6, [.5, -1], dogSit, 1, 0, {joy: .7}); S.sitOn(S.who('old'), Ju, 1376.5, 10.6, [.4, -1], 'thighs', {v: .4});
  // 48th to the turnaround: the coffee house, those who come from the beach
  S.stand(S.who('old'), Ju, 1413.2, 9.7, [.8, -.5], 'pockets', {v: .6, kindly: 2, stoop: .05}); S.walk(S.who('surf', {grip: GB}), 'beach', way(1, 1457.5, 1468), {high: 'boardUp', props: [BOARDS[1]], start: .15}); S.stand(S.who('grown', {extra: ['bag', 'camel']}), Ju, 1454.6, -9.7, [1, .2], 'crossed', {v: .4}); S.pair(S.who('surf', {grip: G1}), S.who('surf', {grip: G1}), 'beach', way(-1, 1505, 1526, T5), {start: .4, apart: .36, a: {high: 'board', side: 1, props: [BOARDS[0]]}, b: {high: 'board', side: 1, props: [BOARDS[3]]}});
  S.sitOn(S.who('grown', {grip: G1}), Ju, 1429.38, 10.28, [1, 0], 'sitCup', {v: .3}, [CUP], .46); S.sitOn(S.who('surf', {grip: G1}), Ju, 1430.54, 10.28, [-1, 0], 'sitCup', {v: .6, talks: 1}, [CUP2], .46); S.talks.push(S.folk.people.at(-1)); S.sitOn(S.who('grown'), Ju, 1435.3, 10.54, [.4, -1], 'thighs', {v: .8});
  S.walk(S.who('surf', {grip: G1}), 'beach', way(-1, 1441, 1452), {high: 'board', side: -1, props: [BOARDS[2]], start: .6}); S.withChild(S.who('grown'), S.who('kid'), 'stroll', way(1, 1503, 1530, T5), {start: .2}); S.stand(S.who('grown', {grip: G1}), Ju, 1472.6, -11.6, [.9, .5], 'cup', {v: .6}, [MUG]);
  // where the line ends: the benches look at the sea
  S.sitOn(S.who('grown'), Ju, 1539.5, 14.25, [1, -.05], 'thighs', {v: .3}); S.sitOn(S.who('grown'), Ju, 1539.5, 14.95, [1, .05], 'hug', {v: .6}); S.sitOn(S.who('old'), Ju, 1539.72, -6.1, [1, .1], 'knees', {v: .2}); S.dogAt(Ju, 1540.1, -7.4, [1, .1], dogSit, 1, 2);
}

/* ---- birds: ravens in pairs on poles and wires, gulls nearer to the sea. They go up when the rider comes and are back when he has gone ---- */
function birds(S, folk, world) {
  const {land} = world, RAVEN = S.raven = bird(1), GULL = bird(0), poles = poleAt(land), west = S.road.kirkham.th(), add = (raven, x, y, z, th, o = {}) => folk.beast([raven ? RAVEN : GULL], birdRest, birdPose, {zone: westOf(x, z) > 1500 ? 'log' : 'street', raven, home: [x, y, z, th], x, y, z, th, each: birdLife, open: 0, pow: 0, bank: 0, pitch: 0, beat: 0, flies: false, arc: 0, laps: 1, speed: 0, round: 1, R: 13, v: raven ? 7.6 : 8.4, high: raven ? 6 : 8, shy: 17, far: 210, size: raven ? .98 : 1.02, seesRider: true, ...o});
  const near = a => poles.reduce((b, q) => abs(q - a) < abs(b - a) ? q : b), arm = (raven, a, off, o) => { const p = near(a), [x, , z] = W(p, 8.35 - off, 0); add(raven, x, land.ground(p, 8.35) + 7.52, z, west + (o?.turn ?? 1.2), o); }, top = (raven, a, off, o) => { const p = near(a), [x, , z] = W(p, 8.35 + off, 0); add(raven, x, land.ground(p, 8.35) + 11.02, z, west + (o?.turn ?? .3), o); };
  // on a wire between two poles: k tenths of the way, h and w as in furniture.js
  const wire = (raven, a, k, [h, w], o) => { const i = poles.indexOf(near(a)), p = poles[i], q = poles[i + 1], t = k / 10, [x, , z] = W(lerp(p, q, t), 8.35 + w, 0); add(raven, x, lerp(land.ground(p, 8.35), land.ground(q, 8.35), t) + h - 1.9 * t * (1 - t), z, west + (o?.turn ?? PI / 2), o); };
  wire(1, 118, 4, [8.5, -.7], {round: -1}); wire(1, 118, 5, [8.5, -.7], {R: 15, turn: 1.75}); top(1, -1250, -.7, {round: -1}); top(1, -1250, .2, {R: 16}); arm(1, -900, 1.7, {}); arm(1, -640, 1.2, {round: -1}); arm(1, -640, 2.0, {R: 16}); wire(1, -330, 3, [11.1, -1.15], {round: -1}); wire(1, -330, 4, [11.1, -1.15], {R: 17}); arm(1, -90, 1.6, {}); arm(1, 455, 1.5, {round: -1}); top(1, 455, .6, {R: 15});
  arm(0, 560, 1.4, {}); arm(0, 700, 2.1, {round: -1}); arm(0, 700, 1.1, {R: 18}); top(0, 790, -.4, {R: 16}); arm(0, 905, 1.7, {round: -1}); top(0, 905, .8, {R: 15});
  // over the last blocks and the dune: some on the ground, some always in the air
  const on = (a, d, turn, o) => { const [x, z] = S.road.judah.to(a, d - JUDAH); add(0, x, S.road.judah.ground(x, z), z, west + turn, {shy: 11, high: 7, ...o}); }; on(1518, 219.5, .6, {}); on(1519.1, 220.3, 2.1, {round: -1, R: 16}); on(1576.4, 200.2, .2, {R: 15}); on(1626, 184.6, -.3, {round: -1}); on(1627.2, 184.1, .4, {R: 16}); on(1668, 206, 0, {});
  for (const [a, d, R, h, r] of [[1180, 216, 19, 17, 1], [1392, 204, 24, 21, -1], [1560, 230, 22, 15, 1], [1610, 170, 27, 19, -1]]) { const [x, z] = S.road.judah.to(a, d - JUDAH); add(0, x, S.road.judah.ground(x, z) + h, z, rnd(a) * 6, {soars: true, flies: true, open: 1, R, round: r, speed: 8, arc: 50, far: 300, shy: 0}); }
}
