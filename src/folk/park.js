// WHO IS OUT IN THE PARK, AND WHERE ONE MEETS THEM: surfers and sunset watchers on the closed ocean highway, joggers, walkers and their dogs, readers on the benches, a child on its first bike, somebody with field glasses at the lake of the heron, a gardener below the windmill.
//   settlePark(S, folk, world)     called by places.js, after the street. S = its Scenes: everything there works here too, S.road.park has meters of the trail (s) and meters to its right on the way down (d)
// The rider comes UP from the sea (w.way = -1): his meters fall, the low sun stands behind him, so whoever comes toward him or looks west has the light on the face. In this file left and right are his: LEFT = d above 0, the side his camera flies on, RIGHT = d below 0. The same people work for a ride the other way (w.way = 1).
// Nobody is in his way: walkers keep to the line of trail.js (node src/folk/check-park.mjs --line measures it in the real page), about 2.7 m left or 2.4 m right of the middle. Even in the deep of the long woods there is somebody every 45 m.
// They wear what people on the street wear, so the park costs no new bodies. The park helper digs and builds after the people are made: on the first evening everybody's feet look for the ground once more (land()).
import {clampTo, ss, W} from '../shared/frame.js';
import {outer} from '../shore/ground.js';
import {BASKETS, GARDEN, BENCHES} from '../park/where.js';
import {J, D} from './body.js';
import {GAIT, makeTrack} from './poses.js';
import {path, along, bikeTalk, CUP, MUG, CUP2, BOARDS, LEASH, CHALK, SKATE} from './places.js';
import {SHUT, TURNS} from './trail.js';
import {phone} from './props.js';
import {LIGHT} from '../shared/device.js';
import {dogSit, dogRest, G} from './animals.js';
import {book, pad, thermos, glasses, firstBike, FIRST, rake, disc} from './gear.js';
const {abs, min, max, floor, round, hypot, atan2, sin, cos, PI} = Math, DEG = PI / 180, SEEN2 = 264 * 264, LEFT = 1, RIGHT = -1, TOWARD = -1, WITH = 1;

/* ---- the clock of the walkers: each group has a meter where the rider shall meet it. As long as nobody can see them (further than 264 m) they are kept so many steps away from that place that both arrive together; from then on they simply walk. So nobody ever turns round before the rider's eyes, and a jogger comes toward him where the view is open.
   Their way is a loop, there and back, so each of them passes that meter in both directions: K holds the step for a ride down and for a ride up ---- */
export class Strolls {
  constructor(folk, park, glade) { this.folk = folk; this.glade = glade; this.list = []; this.last = -999; this.way = 0; const P = park.pace, T = this.T = new Float64Array(P.length + 1); for (let s = 0; s < P.length; s++) T[s + 1] = T[s] + 1 / max(4, P[s]); }
  /** team: [the first one, others who walk with him], s: where, dir: WITH = he walks the way of the ride, TOWARD = toward the rider */
  add(team, s, dir) {
    if (team[0].out) return team; const p = team[0], n = p.mid.length / 2; for (let k = 1; k < team.length; k++) team[k].boss ??= p; const at = Float32Array.from({length: n}, (_, k) => this.glade.near(p.mid[k * 2], p.mid[k * 2 + 1])[0]), find = dir => { let k0 = 0, best = 1e9; for (let k = 0; k < n; k++) { const way = at[(k + 1) % n] - at[(k + n - 1) % n], off = abs(at[k] - s) + (way * dir > 0 ? 0 : 1e4); if (off < best) { best = off; k0 = k; } } return k0; };
    this.list.push({p, s, dir, down: find(dir), up: find(-dir), k: 0, n, met: false, others: team.slice(1).map(q => { const r = q.mid.length / 2 / n; return {q, r, o: q.q0 - p.q0 * r}; })}); return team;
  }
  update(dt, w) {
    if (w.place !== 'park') { this.last = -999; return; }
    const {T} = this, way = w.way === -1 ? -1 : 1, s = clampTo(w.S.s, 0, T.length - 2), step = (s - this.last) * way, jump = way !== this.way || step < -3 || step > 60, i0 = floor(s), now = T[i0] + (T[i0 + 1] - T[i0]) * (s - i0), t = w.t; this.last = s; this.way = way;
    for (let i = 0; i < this.list.length; i++) {
      const g = this.list[i], p = g.p; if (p.gone) continue; if (jump) { g.met = false; g.k = way > 0 ? g.down : g.up; }
      const away = (T[g.s] - now) * way, q = g.k - away * p.pace, k = ((floor(q) % g.n) + g.n) % g.n * 2, dx = p.mid[k] - w.S.x, dz = p.mid[k + 1] - w.S.z, far = dx * dx + dz * dz > SEEN2;
      if (g.met) { const x = p.x - w.S.x, z = p.z - w.S.z; if (far && x * x + z * z > SEEN2 * 1.4) g.met = false; else continue; }
      if (!far && !jump) { g.met = true; continue; } p.q0 = q - t * p.pace; for (let j = 0; j < g.others.length; j++) { const o = g.others[j]; o.q.q0 = p.q0 * o.r + o.o; } if (!far) g.met = true;
    }
  }
}

export function settlePark(S, folk, world) {
  const P = S.road.park; if (!P) return; const {park, glade} = world, people0 = folk.people.length, beasts0 = folk.beasts.length, strolls = folk.strolls = new Strolls(folk, park, glade), G1 = [0, 1], GB = [1, 1];

  /* what they wear: outfits of the street, the same closed hands, in turn */
  const seen = new Set(), wardrobe = {}; for (const {spec: q} of folk.people) { const key = JSON.stringify(q); if (seen.has(key) || q.seed < 100 || q.seed % 100 > 40 || q.extra && q.extra[0] !== 'pack') continue; seen.add(key); const kind = ['', 'grown', '', 'old', 'kid', 'surf', 'run'][floor(q.seed / 100)], k = kind + (q.grip ?? [0, 0]).join('') + (q.extra ? 'pack' : ''); (wardrobe[k] ??= []).push(q); }
  const turn = {}, recent = []; const again = (kind, grip = [0, 0], {sits = false, pack = false} = {}) => { const l = (wardrobe[kind + grip.join('') + (pack ? 'pack' : '')] ?? []).filter(q => !sits || !/coat|dress/.test(q.top[0])); if (!l.length) return S.who(kind, {grip}); let k = turn[kind] = (turn[kind] ?? 2) + (l.length > 8 ? 5 : 1), q = l[k % l.length]; for (let i = 0; i < l.length && recent.includes(q.seed); i++) q = l[++k % l.length]; recent.push(q.seed); if (recent.length > 14) recent.shift(); return q; };

  /* where they are: ways along the free line of a side, long enough for the half minute in which he sees them, never over a street and never into a trunk (SHUT) */
  const th = (s, deg = 0) => P.th(s) + deg * DEG, to = (s, d, x, z) => { const [X, Z] = P.to(s, d); return atan2(x - X, -(z - Z)); }, speed = g => GAIT[g].pace * GAIT[g].n[0], sea = S.road.kirkham.th() - .22;   // sea: where the sun goes down
  // toward the trail, and k degrees of that toward him who comes up
  const facing = (s, side, k = 32) => th(s, -side * (90 - k));
  // from there he walks `before` seconds until he meets the rider; if the way is not free that long, the meeting moves a little up or down the trail. way.meets: where it is now
  const near = (list, s, lo, hi) => { let best = null, far = 1e9; for (const [a, b] of list) { const q = clampTo(s, a, b), e = abs(q - s); if (q >= lo && q <= hi && e < far) { far = e; best = q; } } return best; };
  const leg = (side, wish, dir, gait, {two = 0, lo = 0, hi = 5796, turn: r = .42, out = 0} = {}) => {
    const v = speed(gait), id = (two ? 'Q' : 'P') + side, long = (dir === TOWARD ? 27 : gait === 'jog' ? 38 : 33) * v + 3, ends = m => { let l = lo, h = hi; for (const [a, b] of SHUT[id]) { if (b < m) l = max(l, b + 1); if (a > m) h = min(h, a - 1); if (a <= m && b >= m) return null; } const a = near(TURNS[id][0], max(l, m - long), l, m), b = near(TURNS[id][1], min(h, m + long), m, h); return a === null || b === null ? null : [a, b]; };
    let best = null, most = -1e9, meets = wish; for (let k = 0; k <= 40; k++) for (const m of k ? [wish - k * 1.5, wish + k * 1.5] : [wish]) { const e = ends(m); if (!e) continue; const [a, b] = e, ahead = (dir === TOWARD ? m - a : b - m) / v, back = (dir === TOWARD ? b - m : m - a) / v, good = min(ahead, 17) + min(back, 7) * 1.4 - abs(m - wish) * .16; if (good > most) { most = good; best = e; meets = m; } }
    const [a, b] = best ?? [wish - 8, wish + 8], way = path(P, along(two ? {line: P.two} : P, side, a, b).map(([s, d]) => [s, d + side * (out + r * (1 - ss(.4, 3, min(s - a, b - s))))]), {turn: r, soft: .6}); way.meets = meets; return way; };   // where he turns round he is further from the wheels
  const meet = (team, way, dir) => strolls.add(Array.isArray(team) ? team : [team], round(way.meets), dir);
  const walks = (side, s, dir, kind, gait, o = {}, pose = {}, props = []) => { const way = leg(side, s, dir, gait, o); return meet(S.walk(again(kind, o.grip ?? (props.length ? G1 : [0, 0]), o), gait, way, {props, ...pose}), way, dir); };
  const jogs = (side, s, dir, o) => walks(side, s, dir, 'run', 'jog', {grip: GB, ...o});
  // the dog runs at the walker's right hand, a good meter ahead
  const dogs = (side, s, dir, build, coat, o = {}) => { const gait = o.gait ?? 'stroll', way = leg(side, s, dir, gait, {two: 1, ...o}); return meet(S.dogWalker(again(o.kind ?? 'grown', G1), gait, way, build, coat, {trot: o.trot ?? build === 1}), way, dir); };
  const pairs = (side, s, dir, a, b, o = {}) => { const gait = o.gait ?? 'stroll', way = leg(side, s, dir, gait, {two: 1, turn: .5, ...o}); return meet(S.pair(again(a, o.a?.props ? G1 : [0, 0]), again(b, o.b?.props ? G1 : [0, 0]), gait, way, {apart: .30, a: o.a, b: o.b}), way, dir); };
  const hands = (side, s, dir, o = {}) => { const way = leg(side, s, dir, 'stroll', {two: 1, turn: .5, ...o}); return meet(S.withChild(again('grown'), again('kid'), 'stroll', way), way, dir); };
  const surfer = (side, s, dir, k, o) => walks(side, s, dir, 'surf', 'beach', o, {high: 'board', side: 1}, [BOARDS[k]]);
  // a child on its first bike, both feet pushing; the grown-up walks between it and the rider
  const bike1 = firstBike(), rides = (side, s, dir, o = {}) => { const way = leg(side, s, dir, 'stroll', {two: 1, turn: .6, ...o}), inner = dir * side, a = S.walk(again('grown'), 'stroll', way, {aside: .36 * inner, gaze: .25 * inner, gazeUp: .16, kindly: 2}), n = a.mid.length / 2, kid = again('kid', GB), size = kid.tall * .70, k = 2 * round(way.long / (GAIT.scoot.n[0] * size) / 2), b = S.walk(kid, 'scoot', way, {aside: -.36 * inner, n: k, high: 'firstBike', props: [bike1], pace: a.pace * k / n, kindly: 1}); b.q0 = a.q0 * k / n + .3; const roll = way.long / k / FIRST.r; b.each = p => { p.roll = p.q * roll; }; return meet([a, b], way, dir); };
  const stands = (spec, s, d, dir, high = 'pockets', pose = {}, props = []) => { const p = folk.add(spec, {low: 'stand', high, v: ((s * 7) % 10) / 10, ...pose}, props), [x, z] = P.to(s, d); p.wide0 = abs(d); folk.place(p, x, z, dir, P.ground); return p; };
  const talks = (a, b, s, d, turnBy = .3, cups = 0) => S.talk(a, b, P, s, d, {turn: turnBy, cups});
  // two who stand side by side and look the same way, one says something now and then
  const both = (s, d, dir, a = 'grown', b = 'grown', cups = false) => { const p = stands(again(a, cups ? G1 : [0, 0]), s, d, dir + .10, cups ? 'cup' : 'crossed', {talks: 1, gaze: -.22, v: .3}, cups ? [CUP] : []), c = cos(dir), q = sin(dir), x = p.x - c * .78, z = p.z - q * .78, o = folk.add(again(b), {low: 'stand', high: 'pockets', v: .7, gaze: .18, kindly: 2}); folk.place(o, x, z, dir - .06, P.ground); S.talks.push(p); return [p, o]; };
  // somebody who waits with a dog that sits beside him
  const waits = (s, d, dir, build, coat, side = -1) => { const p = stands(again('grown', G1), s, d, dir, 'leash', {side, v: .4}, [LEASH]), c = cos(dir), q = sin(dir), x = p.x - side * c * .55 + q * .5, z = p.z - side * q * .55 - c * .5; p.leash = folk.beast([S.pup(build, coat, 0xb4452f)], dogRest(build), dogSit, {build, x, z, y: P.ground(x, z), th: dir + side * .1, collar: G.collar, joy: .7, far: 170, dog: true, flat: [.26, .48, .60], ground: P.ground}); return p; };
  // the benches of the trail (src/park/where.js: meter, side, where the sitter looks in degrees from the way down) and the one at the bus stop (src/park/muni.js: STOP.bench). x: to the sitter's left
  const BENCH = {...BENCHES, 948: [-4.6, 90]};
  const feet = p => { const c = cos(p.th), q = sin(p.th), k = p.D[D.size], h = x => clampTo(P.ground(p.x - c * x * k + q * .47 * k, p.z - q * x * k - c * .47 * k) - p.y, -.22, .26); p.fl = h(.13); p.fr = h(-.12); };
  const sits = (spec, s, x = 0, high = 'thighs', pose = {}, props = []) => {
    const [d, deg] = BENCH[s], a = th(s, deg), c = cos(a), q = sin(a), [bx, bz] = P.to(s, d), p = folk.add(spec, {low: 'sit', high, real: 1, ...pose}, props), sit = () => { const top = max(P.ground(bx + c * .74, bz + q * .74), P.ground(bx - c * .74, bz - q * .74)) + .468, X = bx - c * x, Z = bz - q * x; p.seat = top - P.ground(X, Z); folk.place(p, X, Z, a, P.ground); feet(p); }; p.wide0 = 4; sit(); p.land = sit; return p; };
  const reads = (s, x, color, kind = 'grown', o = {}) => sits(again(kind, GB, {sits: true}), s, x, 'read', {v: .3, roam: .1, sees: 12, ...o}, [book(color)]);
  const two = (s, a, b, cup) => { const p = sits(again(a, cup ? G1 : [0, 0], {sits: true}), s, .36, cup ? 'sitCup' : 'thighs', {v: .3, talks: 1, gaze: -.3, kindly: 2}, cup ? [cup] : []), q = sits(again(b, [0, 0], {sits: true}), s, -.38, 'thighs', {v: .6, gaze: .25, kindly: 2}); S.talks.push(p); return [p, q]; };
  // two old friends, a steel bottle between them
  const FLASK = thermos(0x3f6b5a, J.B), friends = (s, a = 'old', b = 'old') => { const p = sits(again(a, G1, {sits: true}), s, .40, 'sitCup', {v: .3, gaze: -.35, talks: 1, flask: -.40}, [CUP2, FLASK]), q = sits(again(b, G1, {sits: true}), s, -.42, 'sitCup', {v: .35, gaze: .3, roam: .3}, [MUG]); S.talks.push(p); return [p, q]; };
  // low folding chairs on the asphalt, a cup, and the sun
  const beachChairs = (s, d) => { const dir = [.32, 1]; const p = S.sit(again('grown', G1, {sits: true}), P, s, d, dir, 'sitCup', 1, {v: .3, talks: 1, gaze: -.3, kindly: 2}, [CUP]), q = S.sit(again('grown', [0, 0], {sits: true}), P, s - .95, d - .18, dir, 'thighs', 1, {v: .6, gaze: .15, kindly: 2}, [], 0x35526d); S.talks.push(p); return [p, q]; };
  // the log benches of the old highway (src/shore/things.js) look at the sea: north = meters north of Kirkham. x: to the sitter's left
  const logs = (north, spec, x, high = 'thighs', pose = {}, props = []) => { const a = outer(north) + 4.93, d = north - x, [X, , Z] = W(a, d, 0), top = world.shore.at(a, north) + .575, th = S.road.kirkham.th(), p = folk.add(spec, {low: 'sit', high, real: 1, ...pose}, props), sit = () => { p.seat = top - P.ground(X, Z); folk.place(p, X, Z, th, P.ground); feet(p); }; sit(); p.land = sit; return p; };
  const PHONE = phone(), GLASSES = glasses(), BLUE = 0x35526d, GREEN = 0x4c6b4a;

  /* === from the log at Judah Street north on the old ocean highway, closed to cars: everybody is out to see the light === */
  const pair2 = (north, a, b, cup) => { const p = logs(north, again(a, cup ? G1 : [0, 0], {sits: true}), .34, cup ? 'sitCup' : 'thighs', {v: .3, talks: 1, gaze: -.3, kindly: 2}, cup ? [cup] : []), q = logs(north, again(b, [0, 0], {sits: true}), -.36, cup ? 'thighs' : 'knees', {v: cup ? .6 : 0, gaze: .22, kindly: 2}); S.talks.push(p); return [p, q]; };
  both(5744, -7, sea); walks(LEFT, 5722, TOWARD, 'grown', 'stroll', {}, {kindly: 2}); pair2(232, 'grown', 'grown'); pairs(LEFT, 5700, TOWARD, 'surf', 'surf', {gait: 'beach', out: .3, a: {high: 'board', side: 1, props: [BOARDS[1]]}, b: {high: 'board', side: 1, props: [BOARDS[4]]}}); beachChairs(5688, -4.2); hands(LEFT, 5666, TOWARD, {out: 1.2}); jogs(LEFT, 5648, TOWARD);
  stands(again('grown'), 5653.2, -5.0, th(5653, 150), 'hips', {v: .3, kindly: 2}); stands(again('kid', GB), 5654.6, -5.3, th(5654, -160), 'chalk', {low: 'crouch'}, [CHALK]); dogs(RIGHT, 5636, TOWARD, 0, 0, {out: .4}); pair2(318, 'grown', 'grown', CUP); jogs(LEFT, 5610, WITH, {out: .8}); stands(again('grown', GB), 5592, -4.4, sea, 'glasses', {gazeUp: .02, kindly: 1, sees: 14}, [GLASSES]);
  logs(372, again('old', [0, 0], {sits: true}), .1, 'thighs', {v: .3, kindly: 2}); { const a = outer(372) + 5.3, d = 372.95, [x, , z] = W(a, d, 0); folk.beast([S.pup(1, 1, 0x3f6b70)], dogRest(1), dogSit, {build: 1, x, z, y: P.ground(x, z), th: S.road.kirkham.th() - .1, collar: G.collar, joy: .5, far: 170, dog: true, flat: [.26, .48, .60], ground: P.ground}); }
  walks(LEFT, 5592, TOWARD, 'grown', 'brisk', {out: .1}); rides(LEFT, 5562, TOWARD, {out: .5}); bikeTalk(S, P, [5540, -3.9], again('grown', GB), again('grown')); surfer(LEFT, 5542, TOWARD, 2); pairs(LEFT, 5518, TOWARD, 'grown', 'old', {out: .7}); surfer(RIGHT, 5500, TOWARD, 3, {out: .4}); jogs(LEFT, 5478, TOWARD); walks(RIGHT, 5468, TOWARD, 'grown', 'stroll', {}, {high: 'phone', gazeUp: .30}, [PHONE]); walks(LEFT, 5456, TOWARD, 'old', 'old', {out: .8}, {high: 'back', stoop: .07, kindly: 2}); walks(LEFT, 5434, TOWARD, 'grown', 'brisk', {out: .1}, {kindly: 2}); pair2(505, 'old', 'grown'); dogs(RIGHT, 5428, TOWARD, 1, 3, {out: .5});
  both(5404, 4.4, facing(5404, LEFT, 50), 'grown', 'grown', true); logs(560, again('grown', G1, {sits: true}), .2, 'sitCup', {v: .3, kindly: 2}, [CUP2]); surfer(LEFT, 5374, TOWARD, 0); hands(RIGHT, 5350, TOWARD, {out: .3}); walks(LEFT, 5342, TOWARD, 'grown', 'brisk', {pack: true});
  /* the light at Lincoln Way: who wants to go to the beach waits on the far side */
  waits(5276, 3.4, facing(5276, LEFT, 70), 0, 1); stands(again('surf', G1), 5274.6, 4.4, facing(5274, LEFT, 74), 'board', {side: 1, v: .3, kindly: 2}, [BOARDS[0]]); stands(again('grown'), 5236, 3.4, facing(5236, LEFT), 'pockets', {v: .6, kindly: 2});

  /* === the two windmills and the last railroad trail === */
  stands(again('surf', G1), 5164, P.line(LEFT, 5164) + .5, facing(5164, LEFT, 50), 'board', {side: 1, v: .3, kindly: 2}, [BOARDS[2]]); pairs(LEFT, 5128, TOWARD, 'grown', 'grown'); jogs(RIGHT, 5098, TOWARD, {hi: 5146}); walks(LEFT, 5066, TOWARD, 'grown', 'brisk', {pack: true}); dogs(RIGHT, 5030, TOWARD, 1, 2); walks(LEFT, 4990, TOWARD, 'old', 'old', {}, {high: 'pockets', stoop: .08});
  talks(again('grown'), again('grown'), 4940, 3.1, .25, 0); jogs(LEFT, 4902, TOWARD); walks(RIGHT, 4868, TOWARD, 'grown', 'brisk'); sits(again('grown', G1, {sits: true}), 4818, -.1, 'sitCup', {v: .3, kindly: 2}, [CUP2]); hands(LEFT, 4782, TOWARD); dogs(LEFT, 4736, TOWARD, 0, 2); jogs(RIGHT, 4704, TOWARD);
  walks(LEFT, 4668, TOWARD, 'grown', 'stroll', {}, {high: 'phone', gazeUp: .30}, [PHONE]); reads(4632, .1, BLUE); walks(LEFT, 4596, TOWARD, 'old', 'old', {}, {high: 'back', stoop: .06}); pairs(LEFT, 4528, TOWARD, 'grown', 'grown');
  { const dx = GARDEN.x, dz = GARDEN.z, [px, pz] = P.to(4502, 0), l = hypot(px - dx, pz - dz), x = dx + (px - dx) / l * (GARDEN.r + .9), z = dz + (pz - dz) / l * (GARDEN.r + .9), p = folk.add(again('old', GB), {low: 'stand', high: 'broom', v: .4, stoop: .06, kindly: 2, hails: 30, sees: 34}, [rake()]); folk.place(p, x, z, atan2(px - x, -(pz - z)) + 1.0, P.ground); p.gardener = true; }
  stands(again('grown', G1), 4506.5, 4.3, facing(4506, LEFT, 40), 'phone', {v: .6, kindly: 2}, [PHONE]); friends(4458); stands(again('grown', GB), 4437, 3.05, to(4437, 3.05, -1552, -1242), 'sketch', {v: .3, gaze: -.05, gazeUp: -.20, sees: 11}, [pad(1)]);

  /* === the western woods, the chain of lakes, the bison === */
  pairs(RIGHT, 4398, TOWARD, 'grown', 'old'); walks(LEFT, 4352, TOWARD, 'old', 'old', {}, {high: 'pockets', stoop: .08}); jogs(LEFT, 4268, TOWARD); dogs(RIGHT, 4226, TOWARD, 1, 0); walks(LEFT, 4176, TOWARD, 'grown', 'brisk', {pack: true}); jogs(RIGHT, 4108, WITH); bikeTalk(S, P, [4038, 3.4], again('grown', GB), again('grown')); pairs(LEFT, 3990, TOWARD, 'grown', 'grown');
  friends(3893, 'grown', 'grown'); reads(3846, .15, 0x7b2f2b); walks(LEFT, 3784, TOWARD, 'grown', 'stroll', {}, {high: 'phone', gazeUp: .30}, [PHONE]); jogs(LEFT, 3700, TOWARD); dogs(RIGHT, 3646, TOWARD, 0, 1); talks(again('old'), again('grown'), 3584, 3.6, .3, 1); walks(LEFT, 3548, TOWARD, 'grown', 'stroll', {}, {kindly: 2});
  stands(again('grown'), 3507.5, -3.55, th(3507, -84), 'pockets', {v: .3, kindly: 2, gaze: .2}); stands(again('kid'), 3508.4, -3.85, th(3508, -92), 'easy', {v: .6}); stands(again('kid'), 3506.4, -3.8, th(3506, -70), 'crossed', {v: .2, kindly: 2});
  { const p = sits(again('grown', [0, 0], {sits: true}), 3476, .34, 'back', {v: .7, easy: .5, talks: 1, gaze: -.25}); sits(again('grown', G1, {sits: true}), 3476, -.36, 'sitCup', {v: .3, gaze: .2}, [MUG]); S.talks.push(p); } sits(again('old', [0, 0], {sits: true}), 3342, .2, 'thighs', {v: .3}); stands(again('old'), 3284, -3.75, th(3284, -96), 'back', {v: .5, stoop: .05, kindly: 2}); stands(again('grown'), 3236, 3.2, facing(3236, LEFT, 45), 'crossed', {v: .6, kindly: 2});

  /* === Spreckels Lake === */
  pairs(LEFT, 3176, TOWARD, 'grown', 'grown'); dogs(RIGHT, 3418, TOWARD, 0, 1); stands(again('grown', G1), 3052, 3.2, facing(3052, LEFT, 40), 'cup', {v: .3, kindly: 2}, [MUG]); jogs(LEFT, 3018, TOWARD); two(2972, 'grown', 'grown'); hands(LEFT, 2908, TOWARD); sits(again('old', G1, {sits: true}), 2936, .1, 'sitCup', {v: .3, kindly: 2}, [CUP]); walks(LEFT, 2860, TOWARD, 'old', 'old', {}, {high: 'pockets', stoop: .08});

  /* === the long woods: two with their discs, looking for the basket among the trees (the deep of the woods, 2,122 to 2,300 m, comes at the very end of this list, so that nobody else changes clothes) === */
  stands(again('old'), 2796, 3.3, facing(2796, LEFT), 'back', {v: .4, stoop: .05, kindly: 2}); dogs(LEFT, 2750, TOWARD, 1, 1); pairs(LEFT, 2696, TOWARD, 'grown', 'grown'); jogs(LEFT, 2636, TOWARD); walks(LEFT, 2566, TOWARD, 'grown', 'stroll', {}, {kindly: 2}); bikeTalk(S, P, [2492, 3.4], again('grown', GB), again('surf')); walks(LEFT, 2446, TOWARD, 'grown', 'brisk', {pack: true});
  dogs(LEFT, 2078, TOWARD, 0, 3); walks(LEFT, 2030, TOWARD, 'grown', 'brisk'); { const [bx, bz] = BASKETS[0], d = -5.2, p = stands(again('grown', G1), 1968, d, to(1968, d, bx, bz), 'phone', {v: .2, gaze: .1}, [disc(0x3f6b70)]); stands(again('grown'), 1969.3, d - .4, to(1969, d, bx, bz) - .5, 'hips', {v: .7, talks: 1}); S.talks.push(p); } hands(LEFT, 1922, TOWARD); jogs(LEFT, 1872, TOWARD); pairs(LEFT, 1816, TOWARD, 'grown', 'grown'); bikeTalk(S, P, [1772, 3.6], again('grown', GB), again('grown'));

  /* === Lloyd Lake and its marble doorway === */
  sits(again('grown', GB, {sits: true}), 1708, .1, 'sketch', {v: .3, gaze: .12, gazeUp: .02, sees: 11}, [pad(0)]); two(1652, 'grown', 'grown', MUG); waits(1629, 3.2, facing(1629, LEFT), 0, 2); reads(1604, .25, GREEN, 'old'); jogs(LEFT, 1546, TOWARD); walks(LEFT, 1486, TOWARD, 'old', 'old', {}, {high: 'pockets', stoop: .10}); pairs(LEFT, 1386, TOWARD, 'grown', 'old'); walks(LEFT, 1288, TOWARD, 'grown', 'brisk', {pack: true});
  // the small waterfall, on his right; a father and his child look at it from the other side
  stands(again('grown'), 1233.4, 3.0, th(1233, -100), 'hips', {v: .3, kindly: 2}); stands(again('kid'), 1232.3, 2.85, th(1232, -94), 'easy', {v: .7, gazeUp: -.12});

  /* === Blue Heron Lake: the bird stands below the stone bridge === */
  { const d = -6.1, p = stands(again('grown'), 1171, d, th(1171, -80), 'crossed', {talks: 1, gaze: -.25}); stands(again('grown', G1), 1172.1, d - .1, th(1172, -98), 'cup', {gaze: .2, v: .6}, [CUP]); S.talks.push(p); } dogs(RIGHT, 1136, TOWARD, 1, 1); jogs(LEFT, 1098, TOWARD); hands(LEFT, 1052, TOWARD); pairs(RIGHT, 1016, TOWARD, 'grown', 'grown', {lo: 994}); reads(962, -.2, BLUE);
  // the bus stop (park/muni.js, src/bus): nobody is on the road from 990 to 925. Three wait for a later bus, behind the front door (944 to 946) and clear of it; the camera of the boarding stands at 939.6 and sees them past the door
  { const bag = folk.people.find(p => p.spec.extra?.[0] === 'bag' && !/coat|dress/.test(p.spec.top[0]) && !(p.spec.grip ?? []).some(Boolean))?.spec ?? again('grown'); sits(bag, 948, -.32, 'thighs', {v: .3, gaze: .2, kindly: 2}); stands(again('grown', G1), 949.9, -3.80, th(950, 146), 'bag', {side: -1, v: .4, kindly: 2}, [SKATE]); waits(954.6, -4.30, th(954, 140), 1, 2); }
  sits(again('old', [0, 0], {sits: true}), 905, .33, 'thighs', {v: .3, gaze: -.2, talks: 1}); sits(again('old', [0, 0], {sits: true}), 905, -.34, 'hug', {v: .5, gaze: .15}); rides(LEFT, 882, TOWARD); stands(again('grown', GB), 787, P.line(LEFT, 787) + .4, to(787, 2.9, 1491.3, -1156.2), 'glasses', {gazeUp: .02, sees: 11, kindly: 1}, [GLASSES]);

  /* === Strawberry Hill === */
  sits(again('old', [0, 0], {sits: true}), 741, .2, 'thighs', {v: .3, kindly: 2}); jogs(RIGHT, 690, TOWARD); pairs(LEFT, 634, TOWARD, 'grown', 'grown'); walks(LEFT, 576, TOWARD, 'grown', 'brisk', {pack: true}); walks(LEFT, 516, TOWARD, 'grown', 'stroll', {}, {kindly: 2}); stands(again('grown'), 456, 3.2, facing(456, LEFT), 'hips', {v: .3, kindly: 2}); dogs(LEFT, 402, TOWARD, 0, 0); friends(283); { const p = sits(again('grown', G1, {sits: true}), 213, .36, 'sitCup', {v: .3, talks: 1, gaze: -.3}, [CUP]); sits(again('grown', [0, 0], {sits: true}), 213, -.40, 'back', {v: .7, easy: .5, gaze: .2}); S.talks.push(p); } stands(again('grown'), 182, 3.2, facing(182, LEFT, 40), 'crossed', {v: .4, kindly: 2}); stands(again('run', GB), 100, 3.2, facing(100, LEFT, 44), 'hips', {v: .7, kindly: 2});   /* the path up the hill is too narrow for walkers: they have stopped to look at the view and to catch their breath */ reads(15, .1, 0x9a3b2e);

  /* === the deep of the long woods, between the disc golfers and the next dog: it looked empty === */
  pairs(LEFT, 2300, TOWARD, 'grown', 'grown'); jogs(LEFT, 2254, TOWARD); stands(again('grown', GB), 2209, 3.3, facing(2209, LEFT, 24), 'glasses', {gazeUp: -.34, v: .4, sees: 12, kindly: 2}, [GLASSES]); hands(LEFT, 2166, TOWARD); walks(LEFT, 2122, TOWARD, 'old', 'old', {}, {high: 'back', stoop: .06, kindly: 2});

  /* === the ground is as it will stay: everybody's feet look for it again === */
  let done = false; const people = folk.people.slice(people0), beasts = folk.beasts.slice(beasts0); for (const p of people) p.park = true; for (const a of beasts) a.park = true;
  folk.daily.push(() => { if (done) return; done = true;
    for (const p of people) { if (p.out) continue; if (p.land) { p.land(); continue; } if (!p.track) { folk.place(p, p.x, p.z, p.th, P.ground); continue; } const n = p.mid.length / 2, c = Array.from({length: n}, (_, k) => [p.mid[k * 2], p.mid[k * 2 + 1]]), t = makeTrack(c, (p.low === 'jog' ? .076 : .078) * p.D[D.size], P.ground, p.D[D.size], null); p.track = t.tr; p.mid = t.mid; p.over = t.over; p.y = t.tr[1]; }
    for (const a of beasts) if (a.out) continue; else if (a.way) { const w = a.way.a, n = w.length >> 2, all = !LIGHT; for (let i = 0; i < n; i += all ? 1 : 4) w[i * 4 + 1] = P.ground(w[i * 4], w[i * 4 + 2]); if (!all) for (let i = 0; i < n; i++) if (i & 3) { const b = i & ~3, c = b + 4 < n ? b + 4 : 0; w[i * 4 + 1] = w[b * 4 + 1] + (w[c * 4 + 1] - w[b * 4 + 1]) * (i & 3) / 4; } a.y = w[1]; } else a.y = P.ground(a.x, a.z); });
  return {P, leg, meet, again, th, to, facing, stands, waits, strolls, glade, people, beasts};   // for friday.js: whoever is put into people and beasts gets his feet on the ground, too
}
