// A line to ride, as rows of data: the way (a point per meter), and everything on it that the rules, the band, the camera and the drawing must agree on.
import {clamp, mix, RAD, TUNING, STEP, rollStep, mayRide, cornerSpeed} from './feel.js';
import {POSTS, FENCE} from './posts.js';
import {FRONTS} from './fronts.js';
import {westOf, northOf, W, rnd, seeded} from '../shared/frame.js';
import {JUDAH, RK, RJ, RA} from '../world/land.js';
import {hillRegion} from '../world/region.js';
import {readUpper} from '../world/upper.js';
import {flights} from './flights.js';
import {carLines, rowsOf, sorted} from './lines.js';
import {EDGES} from './edges-street.js';
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const soft = A => A.map((_, i) => { let t = 0; for (let k = -2; k <= 2; k++) t += (3 - Math.abs(k)) * A[clamp(i + k, 0, A.length - 1)]; return t / 9; });
// x east, z south, y height; dir = compass heading in radians (0 north, plus is right), sin = slope over 6 m (plus is down), bend = 1 / radius (plus is right)
export class Way {
  constructor(x, z, y, soften = 0) { let X = Array.from(x), Z = Array.from(z), Y = Array.from(y); while (soften--) { X = soft(X); Z = soft(Z); Y = soft(soft(Y)); } this.n = X.length; this.x = Float64Array.from(X); this.z = Float64Array.from(Z); this.y = Float64Array.from(Y); this.slopes(); this.bend = Float64Array.from(soft(X.map((_, i) => { const k = clamp(i, 2, this.n - 3); return wrap(this.dir(k, k + 2) - this.dir(k - 2, k)) / 2; })));   /* (the two ends have no neighbors: they bend like the third point) */ }
  slopes() { const n = this.n, y = this.y, at = i => clamp(i, 0, n - 1); this.sin = Float64Array.from({length: n}, (_, i) => { const g = (y[at(i - 3)] - y[at(i + 3)]) / (at(i + 3) - at(i - 3)); return g / Math.hypot(1, g); }); }
  dir(a, b) { const n = this.n - 1, i = a < 0 ? 0 : a > n ? n : a, j = b < 0 ? 0 : b > n ? n : b; return Math.atan2(this.x[j] - this.x[i], this.z[i] - this.z[j]); }
  at(A, s) { const i = s < 0 ? 0 : s >= this.n - 1 ? this.n - 2 : Math.floor(s); return mix(A[i], A[i + 1], clamp(s - i, 0, 1)); }
  // a point s meters along and d meters to the right of the line
  // (the direction turns smoothly from one meter to the next, so the offset line has no corners either)
  point(s, d = 0, out = {}) { const i = clamp(Math.floor(s), 0, this.n - 2), h0 = this.dir(i - 1, i + 1), h = h0 + wrap(this.dir(i, i + 2) - h0) * clamp(s - i, 0, 1); out.x = this.at(this.x, s) + Math.cos(h) * d; out.z = this.at(this.z, s) + Math.sin(h) * d; out.th = h; return out; }
}

/* ---- the skateboard: from the tower to the log ---- */
export const FOOT = 2770;                          // the last of the Garden Steps, at the back of Kirkham's sidewalk: from here on the ground is the street's
export const KIRKHAM0 = 4389;                      // on Kirkham the ride's meters are a + 4389
// On the hill the map's line has hard corners. A rider rounds them, about ten meters wide; from the Garden Steps to the end of Judah Street the line stays as it is
const rounded = A => { const box = (V, w) => V.map((_, i) => { let t = 0; for (let k = -w; k <= w; k++) t += V[clamp(i + k, 0, V.length - 1)]; return t / (2 * w + 1); }), S = box(box(Array.from(A), 5), 5); return S.map((v, i) => mix(v, A[i], Math.min(clamp((i - 2735) / 30, 0, 1), clamp((6118 - i) / 10, 0, 1)))); };
export function skateCourse(L, land, lots, H, U = null) {
  const q = L.skate, R = TUNING.rise, corners = q.corners, way = new Way(rounded(L.skateX), rounded(L.skateZ), L.skateY), n = way.n, cross = q.crossings.map(c => ({...c}));
  const legAt = Array.from({length: n}, (_, s) => q.legs.findLast(g => g.starts_at_m <= s)), is = re => legAt.map(g => re.test(g.street)), kir = is(/Kirkham/), jud = is(/^Judah St/), ave = is(/43rd/), dune = is(/Across|stair/);
  const half = legAt.map((g, s) => kir[s] ? RK : jud[s] ? RJ : ave[s] ? RA : g.stairs ? 2.2 : dune[s] ? 4 : 5.5), lane = legAt.map((g, s) => kir[s] ? 4.7 : jud[s] ? 5.2 : half[s] > 5 ? .5 : 0), stairs = legAt.map(g => !!g.stairs);
  // how far from the line the houses let you: before a narrow place the walls close in slowly
  const reach = Float64Array.from(half, (h, s) => h + (s < 2700 ? 1.8 : 3));   // on the hill gardens begin right behind the sidewalk
  for (let s = n - 2; s >= 0; s--) reach[s] = Math.min(reach[s], reach[s + 1] + .16);
  // how far to the side the camera may stand: between the houses beside the stairs it keeps to the middle
  const room = Float64Array.from(half, (h, s) => stairs[s] ? h - .5 : h + 2.4); for (let s = 1; s < n; s++) room[s] = Math.min(room[s], room[s - 1] + .6); for (let s = n - 2; s >= 0; s--) room[s] = Math.min(room[s], room[s + 1] + .6);
  const paved = s => s >= FOOT && s < n;            // from here on the ground is the Sunset's own
  const tows = [[532, 1020], [2296, 2610]];
  // ground under a point. s = where on the line (only the hills need it, until they have their own ground)
  for (let s = FOOT; s < n; s++) way.y[s] = land.base(westOf(way.x[s], way.z[s]), northOf(way.x[s], way.z[s])); { const step = way.y[FOOT] - way.y[FOOT - 1]; for (let s = 2706; s < FOOT; s++) way.y[s] += step * clamp((s - 2706) / (FOOT - 2714), 0, 1); }
  // the two long stairs: Oakhurst Lane, steep and straight with a gentle middle; the Hidden Garden Steps, 148 of them in nine flights
  const steps = H ? [flights(way, 1333, 1482, (slope, k) => slope > .5 ? {n: 21, rest: .95} : slope > .3 ? {n: 11, rest: 1.2} : slope > .14 ? {n: 5, rest: 1.4, most: .34} : slope > .06 ? {n: 2, rest: 1.5, most: .34} : {n: 0}), flights(way, 2709, FOOT, Object.assign((slope, k) => ({n: [10, 10, 16, 10, 10, 23, 23, 23, 23][k] ?? 0, rest: 1.25, most: .34}), {rise: (way.y[2709] - way.y[FOOT]) / 148}))] : []; way.slopes();
  // before Kirkham the hill has its own ground (world/region.js); over the last twenty meters one goes over into the other
  const hill = H ? hillRegion(H, way, half, stairs, steps) : null, upper = U && hill ? readUpper(U, hill) : null, onHill = (x, z, s) => { const q = hill.near(x, z, Math.min(2820, Math.round(s))); return hill.at(q[0], q[1], x, z, q[2]); }, over = s => clamp((s - FOOT + 3) / 4, 0, 1);
  // an old door leans on the dune, left of the middle of the path: a ramp. main.js puts it there from Wednesday on (door.on). Who rises at its edge flies over the whole beach (street-ride.js: leap)
  const door = way.n > 6240 ? {from: 6219.4, to: 6221.5, side: -2.5, half: .45, high: .50, on: false} : null, onDoor = (x, z) => { const q = door.at ??= way.point(door.from, door.side, {}), a = (x - q.x) * Math.sin(q.th) - (z - q.z) * Math.cos(q.th), b = (x - q.x) * Math.cos(q.th) + (z - q.z) * Math.sin(q.th), l = door.to - door.from; return a < 0 || a > l || Math.abs(b) > door.half + .06 ? 0 : door.high * a / l; };
  const base = (x, z, s) => { const k = hill ? over(s) : 1; return k >= 1 ? land.base(westOf(x, z), northOf(x, z)) : k <= 0 ? onHill(x, z, s) : mix(onHill(x, z, s), land.base(westOf(x, z), northOf(x, z)), k); }, rise = (x, z, s) => { if (paved(s)) return s < 6120 ? land.rise(westOf(x, z), northOf(x, z)) * over(s) : door?.on && s > door.from - 2 && s < door.to + 2 ? onDoor(x, z) : 0; if (!hill) return 0; const q = hill.near(x, z, Math.round(s)); return hill.rise(q[0], q[1]) * (1 - over(s)); };
  // how fast the ride is at every place, with no key pressed: what follows is laid out in seconds
  const pace = new Float32Array(n).fill(TUNING.skate.floor); { let s = 0, v = 0; const slow = TUNING.help.corner; for (let k = 0; k < 4e5 && s < n - 41; k++) { const i = Math.floor(s); let may = 99; for (const q of corners) if (q.at_m > s - 4 && q.at_m < s + slow.sees) may = Math.min(may, mayRide(cornerSpeed(q.turn), q.at_m - s - 4, slow.slow)); v = rollStep(v, way.sin[i], TUNING.skate, {stairs: stairs[i], most: may}); pace[i] = Math.max(v, 3); s += Math.max(v, .05) * STEP; } } const paceAt = s => pace[clamp(Math.floor(s), 0, n - 1)];
  // Curbs and low walls to slide on stand at the right edge of the road, where no driveway cuts it. The parked cars leave a gap before each
  const mouth = (s, w, m = 6) => { if (upper && s < 2782) for (let k = -m; k <= m; k += 2) if (hill.openAt(s + k, w) > .05) return true; return false; }, driveway = (s, w, m) => !!upper && s < 2782 && upper.drives.some(g => g.side === w && Math.abs(g.s - s) < m + g.half);
  const free = (s, to) => { if (upper && s < 2782) { for (let k = s - 2; k <= to + 2; k += 2) if (mouth(k, 1, 2) || driveway(k, 1, 1)) return false; return true; } if (!paved(s) || s > 6120) return true; if (s < 5930 && to > 5876) return false; /* people wait for the train at 46th Avenue */ const o = ave[Math.floor(s)] ? null : kir[Math.floor(s)] ? 'K1' : 'J1'; if (!o) return true; const a = westOf(way.x[Math.floor(s)], way.z[Math.floor(s)]), b = a + to - s; return land.drives[o].every(g => g < a - 2.4 || g > b + 2.4); };
  const walls = []; for (let s = 110, k = 0, last; s < n - 160; s += 2) for (const long of [20, 15, 10]) { let to = s + long; const fits = to => half[s] > 5 && half[to] === half[s] && free(s, to) && cross.every(c => c.at_m < s - 34 || c.at_m > to + 9) && corners.every(c => Math.abs(c.at_m - s) > 45) && !tows.some(t => s > t[0] - 20 && s < t[1] + 20); if (s - (last ?? -99) > 90 && fits(to)) { last = to; for (const more of [12, 8, 4]) if (fits(to + more)) { to += more; break; } const low = k % 2 && s > 2790 && !ave[s]; /* on the hill and on 43rd nothing but the curb is drawn there */ walls.push({kind: low ? rnd(s) < .5 ? 'rail' : 'planter' : 'curb', from: s, to, side: half[s] + .1, high: low ? .45 : .15}); k++; break; } }   // where there is room, long enough for two seconds at this speed
  // Every crossing that falls away behind is a big edge. Between them something small about every three seconds. Every fourth block of Kirkham rests
  const lips = []; { const big = cross.map(c => c.at_m + 8).filter(s => s < n - 100 && way.sin[Math.round(s) + 4] > .01 && corners.every(c => Math.abs(c.at_m - s) > 12) && !tows.some(t => s > t[0] - 10 && s < t[1])), rests = s => s > 2800 && s < 5330 && cross.filter(c => c.at_m > 2800 && c.at_m < s).length % 4 === 3; let last = 60;
    // and one right before every rail and curb: rise there and you come down on it
    const lead = walls.map(w => w.from - .5 * paceAt(w.from)).filter(s => s > 75 && !rests(s) && half[Math.floor(s)] > 5 && corners.every(c => Math.abs(c.at_m - s) > 14) && big.every(b => s - b > 1.25 * paceAt(s) || b - s > 1.25 * paceAt(s))), fixed = [...big.map(s => ({s, big: true})), ...lead.map(s => ({s}))].sort((a, b) => a.s - b.s);
    for (const {s, big: B} of [...fixed, {s: n - 90, big: true}]) { const room = s - last - 16, m = Math.floor(room / (2.9 * paceAt((s + last) / 2))); for (let k = 1; k <= m; k++) { const at = last + room * k / (m + 1); if (half[Math.floor(at)] > 5 && !rests(at) && corners.every(c => Math.abs(c.at_m - at) > 14)) lips.push({at, lift: R.small}); } if (s < n - 95) lips.push(B ? {at: s, lift: R.avenue, big: true} : {at: s, lift: R.small, lead: true}); last = s; } }
  // Parked cars, on both sides between the driveways. Three spots in four are taken, always the same ones
  const things = [], CARS = [{long: 2.05, wide: .90, high: 1.38, body: 0}, {long: 2.35, wide: .92, high: 1.42, body: 1}, {long: 2.25, wide: .94, high: 1.78, body: 2}], row = {'-1': [], 1: []};
  // 0 hatchback, 1 station wagon, 2 surfer's van: never three of one kind in a row, no two vans close together; more vans toward the beach
  const car = (s, w, seed) => { const L = row[w]; let k = rnd(seed * 3.7 + 1) < (s > 5480 ? .24 : .11) ? 2 : rnd(seed * 1.9 + 5) < .5 ? 0 : 1; if (k === 2 && L.slice(-3).includes(2)) k = seed & 1; if (k < 2 && L.at(-1) === k && L.at(-2) === k) k = 1 - k; L.push(k); return CARS[k]; }, clear = s => cross.every(c => Math.abs(c.at_m - s) > 11.5) && corners.every(c => Math.abs(c.at_m - s) > 14);
  for (let s = 8; s < n - 170; s += 1) { const h = half[s]; if (h <= 5) continue; for (const w of [-1, 1]) {
    const street = kir[s] ? 'K' : jud[s] ? 'J' : '', k = `last${w}`; if (s < (things[k] ?? 0) || !clear(s) || w > 0 && walls.some(q => s > q.from - 32 && s < q.to + 4)) continue;
    if (street) { const a = westOf(way.x[s], way.z[s]); if (land.drives[street + w].some(g => Math.abs(g - a) < 4.5) || w > 0 && street === 'K' && a > 95 && a < 182) continue; }   // the block with the chalk wave (34th to 35th) keeps its right side free
    if (!street && (mouth(s, w) || driveway(s, w, 2.7))) continue;
    things[k] = s + (street ? 5.3 + rnd(s * 3 + w) * .7 : 6.1); if (rnd(s * 7 + w * 3) < (street ? .78 : s < 330 ? .22 : .58)) { const seed = s * 2 + (w > 0 ? 1 : 0); things.push({...car(s, w, seed), s, side: w * (h - 1.1), row: 1, kind: 'car', seed}); } } }
  // Poles and young trees: a hand goes out and the rider swings past
  for (const [a, d, k] of land.T.trees) { const j = Math.abs(d - JUDAH) < 14, o = j ? d - JUDAH : d; if (Math.abs(o) > (j ? 9.4 : 7.8) && Math.abs(o) < (j ? 12 : 12.2) && a > -1590 && a < (j ? 1500 : 930) && (!j || a > 960)) things.push({long: .15, wide: .15, high: 9, thin: true, kind: 'tree', s: a + (j ? 5542 - 945.4 : KIRKHAM0), side: o}); }
  for (let s = 36, w = 1; s < 2700; s += 38) if (half[s] > 5) { let at = s; while (at < s + 14 && (mouth(at, w, 2) || driveway(at, w, .6))) at++; things.push({long: .15, wide: .15, high: 9, thin: true, kind: 'post', s: at, side: w * (half[at] + .75)}); w = -w; }   // the hill's lamp posts, left and right in turn
  // Everything else that stands beside the street, read from the drawn world (posts.js): one steers around it, softly, like around the trees. Where houses and steps come nearer, the edge of the free way comes with them, slowly
  for (const [s, side, long, wide, high] of POSTS) things.push({s, side, long, wide, high, thin: true, kind: 'pole'});
  const fence = [Float32Array.from(reach), Float32Array.from(reach)]; for (const [from, to, w, at] of FENCE) for (let s = from; s <= to; s++) { const F = fence[w > 0 ? 1 : 0]; F[s] = Math.min(F[s], at); } for (const F of fence) { for (let s = n - 2; s >= 0; s--) F[s] = Math.min(F[s], F[s + 1] + .16); for (let s = 1; s < n; s++) F[s] = Math.min(F[s], F[s - 1] + .25); }
  // how far from the middle walls, steps and hedges really stand (99: nothing as far out as a leaning head comes), and which of them are walls that a hand can glide along. Only the rider's body asks: beside them he rides upright (rider/body.js: beside, palm)
  const front = FRONTS.map(F => Float32Array.from(half, (h, s) => F.charCodeAt(s) > 45 ? h + (F.charCodeAt(s) % 256 - 45) * .05 : 99)), smooth = FRONTS.map(F => Uint8Array.from(half, (h, s) => +(F.charCodeAt(s) > 255)));
  // Something that stands in the lane by itself, now and then: a double-parked car, or a bin. Each looks for the nearest free place around its spot
  { const r = seeded(11), ok = s => { const i = Math.floor(s), h = half[i]; return i > 60 && i < n - 200 && h > 5 && h < 9.5 && clear(s) && !tows.some(t => s > t[0] - 15 && s < t[1] + 15) && !walls.some(w => s > w.from - 40 && s < w.to + 20) && !lips.some(l => s - l.at > -9 && s - l.at < (l.big ? 2.1 : 1.35) * paceAt(s)); };
    for (let s = 170; s < n - 220; s += 150 + 190 * r()) { let at = null; for (let k = 0; k < 50 && at === null; k++) { const x = s + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5; if (ok(x)) at = x; } const parked = r() < .5, off = r(); if (at === null) continue; const i = Math.floor(at), h = half[i];
      things.push(parked ? {...CARS[0], s: at, side: h > 6.5 ? 4.35 : 1.6, kind: 'double', seed: i} : {long: .3, wide: .3, high: 1.0, s: at, side: lane[i] - .2 + 1.5 * (off - .5), kind: 'bin', seed: i}); s = Math.max(s, at); } }
  // what makes the small edges visible: the road swells there and falls away
  for (const l of lips) if (!l.big && paved(l.at) && l.at < 6110 && !ave[Math.floor(l.at)]) { const i = Math.floor(l.at); land.addSwell(kir[i] ? 'K' : 'J', westOf(way.at(way.x, l.at), way.at(way.z, l.at)) + .2); }
  // the steel handrail of the long stairs, flight after flight: whoever comes down on it slides. It is high, so it takes a real jump from its own side of the steps; nobody is drawn to it from the middle
  for (const [k, from, to] of [[0, 1341, 1388], [0, 1420, 1461], [1, 2721, 2767]]) if (steps[k]) walls.push({kind: 'rail', from, to, side: -(half[from] + .17), high: 1.0, reach: 1.9, edge: steps[k].edge});
  // and on their right the low concrete edge of the steps
  for (const [k, from, to, high] of [[0, 1341, 1388, .20], [0, 1420, 1461, .20], [1, 2721, 2767, .42]]) if (steps[k]) walls.push({kind: 'wall', from, to, side: half[from] + .17, high, reach: 1.6, edge: steps[k].edge}); walls.sort((a, b) => a.from - b.from);
  things.sort((a, b) => a.s - b.s);
  // Every piece of curb with no parked car before it and no driveway in it, on both sides; every parked car; and what else stands there, low and long enough (edges-street.js). The walls above are among them
  const curbs = []; { const cars = {'-1': [], 1: []}; for (const o of things) if (o.kind === 'car') cars[Math.sign(o.side)].push(o); const wideStreet = c => /19th|Sunset/.test(c.street) ? 17 : 10.5;
    const shut = (s, w) => { if (half[s] <= 5 || half[s + 1] !== half[s] || cross.some(c => Math.abs(c.at_m - s) < wideStreet(c)) || corners.some(c => Math.abs(c.at_m - s) > 0 && Math.abs(c.at_m - s) < 12) || cars[w].some(o => Math.abs(o.s - s) < o.long + .7) || walls.some(q => !q.edge && q.side * w > 0 && s > q.from - 3 && s < q.to + 3)) return true; if (s < 2782) return !!upper && (mouth(s, w, 1) || driveway(s, w, .6)); if (!paved(s) || s > 6118 || w > 0 && s > 5876 && s < 5932) return true; const o = ave[s] ? null : (kir[s] ? 'K' : 'J') + w; if (!o) return false; const a = westOf(way.x[s], way.z[s]); return (land.drives[o] ?? []).some(g => Math.abs(g - a) < 2.5); };
    for (const w of [-1, 1]) for (let s = 60, a = -1; s < n - 130; s++) { const no = shut(s, w); if (!no && a < 0) a = s; if (a >= 0 && (no || s - a >= 34)) { if (s - a >= 5) curbs.push({kind: 'curb', from: a + .3, to: s - .3, side: w * (half[a] + .1), high: .15}); a = -1; } } }
  const lines = sorted([...walls, ...curbs, ...carLines(things, s => way.at(way.sin, s)), ...rowsOf(EDGES)]); return {id: 'skate', door, way, n, legAt, legs: q.legs, half, reach, fence, front, smooth, room, lane, stairs, cross, corners, stretches: q.stretches, tows, lips, walls, lines, things, pace, base, rise, paved, hill, upper, steps, kind: 'board', end: n - 4};
}
