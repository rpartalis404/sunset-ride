// THE SMALL MOMENTS that people and animals play (src/rules/moments.js; reference/week.md, 3 to 6): two ravens under the tower, a cat on the long stairs, two strings, a disc that floats across the trail, a model ship, three friends and a click of steel. The dog has a file of its own: dog.js.
//   folk.moments = {ravens, cat, fiddler, thrower, sailor, petanque, barks, dog}, each one fixed object:
//     place, s, from, to   where it lies on the ride, in the world's own meters (the cat's change with the day, those of the park with the way: see way below)
//     look {x, y, z}       always up to date: where the rider's eyes and the leaning view may go
//     near                 true while the rider is close enough to meet it and it has something to show
//     found                true from the picture in which it answered, until the ride starts again, jumps or goes elsewhere
//     answer(how)          the rider rises, hops, slides or does a style near it. What each of them does then stands above it below. It may be called too early: then the thing waits until he is close enough to see it
//   folk.wonders.update(dt, w)   runs them all, before every picture (index.js)
//   way: w.way is 1 where the meters grow (the skater, down to the sea) and -1 where they fall (the bike, from the sea up to the hill). spans = {1: [s, from, to], -1: [s, from, to]}: what is true on each way; it is set when a ride begins.
//   In the park "right" and "left" below mean the rider's own, whichever way he comes. Its meters d count to the right of the way down, so they are plus on the climbing rider's left, the side his camera flies on
// Distances grow with the rider's speed (he rolls at 8 to 15 m/s, 20 at most): what begins before he comes begins so many seconds before.
// Nothing is built, no object made while riding.
import {lerp, ss, clampTo, D3} from '../shared/frame.js';
import {JUDAH} from '../world/land.js';
import {makeYard} from '../rules/yard.js';
import {LOG} from '../shore/things.js';
import {makeLakes} from '../park/lakes.js';
import {PAVILION, COURT} from '../park/where.js';
import {J} from './body.js';
import {M as MM, put, turn, turnOn, hang} from './bones.js';
import {COLS} from './living.js';
import {DISC, BOULE} from './poses.js';
import {birdRest, birdPose} from './animals.js';
import {LOOKS, newel} from './known.js';
import {Solid} from './solid.js';
import {makeDog} from './dog.js';
import {disc, basket, BASKET, perch, boule, boules, remote, looseCap, erhu, ship, shipRest, SHIP} from './gear.js';
const {sin, cos, abs, min, max, hypot, atan2, sqrt, exp, floor, round, PI} = Math, TAU = PI * 2, UNIT = new Float64Array(93), wrap = a => a - TAU * round(a / TAU), near1 = (v, to, k) => v + (to - v) * k, at3 = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; };
/** the disc golfer's hole for each way: where he stands [s, d], where the disc crosses the trail, where his basket stands, where a missed disc comes down, and to which side of the rider it floats (1: from his left to his right) */
export const GOLF = {1: {tee: [2287, 5], cross: 2303, basket: [2328, -3.6], miss: [2314.5, -4.4], over: -1}, [-1]: {tee: [2362, 3.4], cross: 2348, basket: [2324, 3.0], miss: [2338.5, -4.6], over: 1}};
/** where the free joint A of somebody is in the world: what he holds there leaves from exactly that place. A guess [x, y, z in his own space] if he is not drawn just now */
const held = (folk, p, out, gx, gy, gz) => { const q = folk.life?.joints, o = (p.row * COLS + J.A * 3) * 4; if (p.row > 0 && q) { out[0] = q[o + 3]; out[1] = q[o + 7]; out[2] = q[o + 11]; return out; } const c = cos(p.th), s = sin(p.th); out[0] = p.x - c * gx + s * gz; out[1] = p.y + gy; out[2] = p.z - s * gx - c * gz; return out; };
/** a piece that lies flat, leans and spins in that leaning plane. Its far edge hangs a little: seen from behind at its own height it would be only a thin line */
const spins = a => { put(0, 0, 0, 0); turn(0, 0, a.pitch, a.roll); hang(1, 0, 0, 0, 0); turnOn(1, 0, a.spun, 0, 0); };

export function makeMoments(folk, world, S) {
  const M = folk.moments = {}, all = [], add = (id, place, s, from, to, o) => { const m = M[id] = Object.assign({id, place, s, from, to, look: {x: 0, y: 0, z: 0}, near: false, found: false, asked: false, answer() { m.asked = true; }}, o); all.push(m); return m; }, none = [], sound = (name, kind) => { const q = {x: 0, y: 0, z: 0, on: false, kind, v: 0, ring: 0, loud: 1}; world.spots.set(name, q); return q; };
  ravens(folk, world, S, add, sound); cat(folk, world, S, add); const n0 = folk.people.length; folk.zone = 'park'; if (S.road.park) { fiddler(folk, world, S, add, sound); thrower(folk, world, S, add, none); sailor(folk, world, S, add); petanque(folk, world, S, add, none); folk.zone = 'all'; makeDog(folk, world, S, add, sound); } for (let i = n0; i < folk.people.length; i++) folk.people[i].trail = true;   // for check-park.mjs
  let last = 0, was = '', way = 0; folk.wonders = {list: all, update(dt, w) {
    const place = w.place || 'street', s = w.S?.s ?? 0, now = w.way === -1 ? -1 : 1, step = (s - last) * now, again = place !== was || now !== way || step < -3 || step > 60; last = s; was = place; way = now;
    for (let i = 0; i < all.length; i++) { const m = all[i], here = m.place === place; if (again) { const q = m.spans && m.spans[way]; if (q) { m.s = q[0]; m.from = q[1]; m.to = q[2]; } m.found = m.asked = false; m.reset(s, here, way, place); } m.near = here && s >= m.from && s <= m.to; m.step(dt, w, s, here, way); }
  }};
  return M;
}

/* ---- TWO RAVENS UNDER THE TOWER. They sit on an old rail at the curb, left of the waiting skater, where he and the title's camera both see them.
   answer: both drop off the rail, open their wings, overtake him and fly 14 to 22 m ahead (a little more when he is fast), 5 to 8 m high, for a good eight seconds, one croak at the start; then they climb out to both sides and are gone until the next ride ---- */
function ravens(folk, world, S, add, sound) {
  const H = S.road.hill, {skate} = world, {way} = skate, pt = {}, D0 = -6.25, S0 = .5, croak = sound('ravens at the tower', 'raven'), rail = S.still(perch, H, S0, D0, [1, 0], 170), y0 = rail.y + .96, high = (x, z, s) => skate.base(x, z, s) + skate.rise(x, z, s);
  const two = [-1.0, .55].map((u, k) => { const [x, z] = H.to(S0 + u, D0), th = H.th(0) + (k ? .55 : 1.0); return folk.beast([S.raven], birdRest, birdPose, {raven: 1, bird: true, k, home: [x, y0, z, th], x, y: y0, z, th, open: 0, pow: 0, bank: 0, pitch: 0, beat: 0, vx: 0, vy: 0, vz: 0, gs: 0, clock: -1, far: 190, size: .98, seesRider: true}); });
  const m = add('ravens', 'street', 4, -1, 60, {birds: two, answer() { if (m.found) return; m.found = true; croak.ring++; for (const a of two) a.clock = -.42 * a.k; for (const a of two) a.flies = true; },
    reset() { for (let k = 0; k < 2; k++) { const a = two[k], h = a.home; a.flies = a.gone = false; a.clock = -1; at3(a, h[0], h[1], h[2]); a.th = h[3]; a.open = a.pow = a.bank = a.pitch = a.vx = a.vy = a.vz = 0; a.gs = 0; } croak.on = false; },
    step(dt, w, s, here) {
      m.near = m.near && !m.found; let best = 1e9, q = two[0]; for (let k = 0; k < 2; k++) { const a = two[k]; if (a.flies && here) fly(a, dt, w, s); const d = (a.x - w.S.x) ** 2 + (a.z - w.S.z) ** 2; if (d < best && !a.gone) { best = d; q = a; } }
      if (m.found) near2(m.look, q.x, q.y + .1, q.z, dt); else at3(m.look, (two[0].x + two[1].x) / 2, y0 + .2, (two[0].z + two[1].z) / 2); croak.on = m.found && two[0].clock < 9 && !two[0].gone; at3(croak, q.x, q.y, q.z);
    }});
  const near2 = (o, x, y, z, dt) => { const k = 1 - exp(-dt * 6); o.x += (x - o.x) * k; o.y += (y - o.y) * k; o.z += (z - o.z) * k; };
  // one bird: it falls off the rail, then steers to a point that wanders before the rider; later it only climbs
  const fly = (a, dt, w, s) => {
    if (a.gone || dt <= 0) return; const T = a.clock += dt, k = a.k; if (T < 0) return; let wx, wy, wz, rate = 10; const c = cos(a.th), q = sin(a.th);
    if (T < .34) { wx = q * 3 + sin(H.th(0) + PI / 2) * 2.2; wz = -c * 3 - cos(H.th(0) + PI / 2) * 2.2; wy = T < .20 ? -1.5 : .6; a.gs = s + 5; rate = 16; }
    else if (T < 8.6) {
      const quick = max(0, (w.ride?.v ?? 0) - 8), ahead = 16.6 + k * 2.4 + quick * .45 + 2.3 * sin(T * .7 + k * 2), side = (k ? 1.9 : -1.7) + 1.3 * sin(T * .83 + k * 2.4), v0 = max(6.4, w.ride?.v ?? 0); a.gs = max(a.gs + 6.4 * dt, min(a.gs + (22 + quick) * dt, s + ahead)); way.point(min(a.gs, way.n - 3), side, pt); const y = high(pt.x, pt.z, min(a.gs, way.n - 3)) + 6.4 + k * .55 + .95 * sin(T * .9 + k * 1.9), fx = sin(pt.th), fz = -cos(pt.th), l = .95;
      wx = fx * v0 + (pt.x - a.x) * l; wz = fz * v0 + (pt.z - a.z) * l; wy = clampTo((y - a.y) * 1.2, -3, 3.4); const h = hypot(wx, wz), top = max(17, v0 + 9); if (h > top) { wx *= top / h; wz *= top / h; }
    } else { way.point(min(a.gs, way.n - 3), 0, pt); const e = pt.th + (k ? .62 : -.50) * ss(8.6, 12, T); const v0 = max(11, (w.ride?.v ?? 0) * .95); wx = sin(e) * v0; wz = -cos(e) * v0; wy = 2.9 * ss(8.6, 10, T); rate = 5; if (T > 24) { a.gone = true; return; } }
    const ax = wx - a.vx, ay = wy - a.vy, az = wz - a.vz, g = hypot(ax, ay, az), f = min(1, rate * dt / max(g, 1e-4)); a.vx += ax * f; a.vy += ay * f; a.vz += az * f; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; const v = hypot(a.vx, a.vz), to = atan2(a.vx, -a.vz), d = wrap(to - a.th), n = 1 - exp(-dt * 5); if (v > .4) a.th += d * min(1, dt * 7);
    a.open = ss(.02, .30, T); a.bank = near1(a.bank, clampTo(d * 3.2 * min(1, v / 9), -.85, .85), n); a.pitch = near1(a.pitch, clampTo(-a.vy / max(v, 3) * .8, -.6, .5), n); const glide = ss(-.1, .35, sin(T * 1.05 + k * 2.1)) * ss(2.2, 3.2, T), work = max(ss(3, 1.4, T), clampTo(a.vy * .35 + .25, 0, 1), 1 - glide * .95); a.pow = near1(a.pow, .10 + .90 * work, n); a.beat += dt * lerp(9, 27, work);
  };
}

/* ---- THE CAT OF THE LONG STAIRS. Monday on the first post of the handrail, Tuesday and Wednesday on a post like it in the wall beside the second and the third landing (on the wall itself nobody saw it from the ride), Thursday on the last post at the foot of the steps, Friday asleep on the deck of the neighbor's bike.
   answer: from Tuesday to Thursday the rider is on the steps, where he cannot jump, so Space alone (he goes down on his knees) is as good as a jump. Monday to Thursday it gets up as soon as the rider is 11 m away (1.25 seconds away if he is fast), hops down and runs along the top of the right wall, never in his way, to the next landing, sits down there and watches him pass. On Friday it lifts its head, looks at him and sleeps on ---- */
function cat(folk, world, S, add) {
  const {skate} = world, H = S.road.hill, F = skate.steps[0], side = skate.half[round((F.from + F.to) / 2)] + .17, a0 = F.treads[0].s1 - 1.5, a1 = F.to - .4, n = round((a1 - a0) / .8), TOP = Float64Array.from({length: n + 1}, (_, i) => F.edge(min(lerp(a0, a1, i / n), F.to - .05)) + .20), who = folk.who.cat, a = who.beast, z = who.asleep, P = [0, 0, 0], pt = {}, bike = folk.who.neighbor.bike;
  const wall = s => { const f = clampTo((s - a0) / (a1 - a0), 0, 1) * n, i = min(n - 1, floor(f)); return lerp(TOP[i], TOP[i + 1], f - i); }, ground = (x, z, s) => skate.base(x, z, s) + skate.rise(x, z, s);
  // its way down: on the pavement beside the rail, up on the wall; at the foot of the steps down again and straight over the road to the far pavement, where he sees it sit; if he is too near for that already, to the corner of the right one
  const E0 = a1 - .35, [ex, ez] = H.to(E0, side), [gx, gz] = H.to(1480, 0), ENDS = [[1486.6, -6.5], [1488.5, 6.4]].map(([u, v]) => { const [x, z] = H.to(u, v); return {x, z, long: hypot(x - ex, z - ez), th: atan2(x - ex, ez - z), back: atan2(gx - x, z - gz)}; }); let end = ENDS[0];
  const on = s => { const k = ss(a0 - .05, a0 + .40, s) * ss(E0 + .55, E0, s), u = max(0, s - E0) / end.long, d = lerp(s < a0 + 1 ? side + .28 : side, side, k); skate.way.point(min(s, E0), d, pt); if (u > 0) { pt.x = lerp(ex, end.x, u); pt.z = lerp(ez, end.z, u); } P[0] = pt.x; P[2] = pt.z; P[1] = lerp(ground(pt.x, pt.z, s), wall(s), k) + (k > 0 && k < 1 ? .10 * sin(k * PI) : 0); return P; };
  const [ps, pd, py] = who.at, PLACES = [[ps, 1345.75], [1385.10, 1392.95], [1407.0, 1414.9], [1479.2, E0 + ENDS[0].long]], q = {s: 0, to: 0, T: -1, goes: false, there: false}; let day = -1;
  // its posts: v = side of the ride's line, hop = where it lands: beside the wall on Monday, on top of it further down
  const POSTS = PLACES.map(([s], k) => { if (!k) { const [x, z] = H.to(ps, pd); return {x, y: py, z, v: pd, hop: side + .28}; } skate.way.point(s, side + .02, pt); const y = ground(pt.x, pt.z, s); folk.still(newel(new Solid().world(pt.x, y, pt.z, H.th(s)), .19), pt.x, pt.z, 170); return {x: pt.x, y: y + 1.10, z: pt.z, v: side + .02, hop: side}; });
  const sit = (s, post) => { on(s); if (post) at3(a, post.x, post.y, post.z); else at3(a, P[0], P[1], P[2]); a.th = H.th(s) - 2.55; a.sits = 1; a.v = a.hop = a.tail = 0; a.lost = true; };
  a.ground = (x, zz) => a.y + (a.rise ?? 0) * ((x - a.x) * sin(a.way0 ?? 0) - (zz - a.z) * cos(a.way0 ?? 0)); a.each = null;
  const m = add('cat', 'street', 1331, 1296, 1336, {beast: a, bike: false, answer() { m.asked = true; },
    today(d) { day = d; const e = PLACES[d]; m.bike = !e; a.gone = !e; z.gone = !m.bike; if (e) { m.s = round(e[0]); m.from = e[0] - 36; m.to = e[0] + 5; } else { m.s = folk.who.neighbor.waits[0]; m.from = m.s - 22; m.to = skate.tows[0][1]; } m.reset(0); },
    reset() { q.T = -1; q.goes = q.there = false; z.wake = 0; m.woke = 0; const e = PLACES[day]; if (e) { q.s = e[0]; q.to = e[1]; a.rise = 0; sit(e[0], POSTS[day]); } },
    step(dt, w, s, here, way) {
      here &&= way > 0; if (m.bike) { const k = s > 1100 ? 1 : 0; m.s = folk.who.neighbor.waits[k]; m.from = m.s - 22; m.to = skate.tows[k][1]; m.near = here && s >= m.from && s <= m.to; sleep(dt, w); return; }
      if (here && day > 0 && w.ride?.sink && s > m.from && s < q.s + 2) m.asked = true;   // on the stairs nobody can jump (rules/street-ride.js): there it is enough that he goes down on his knees
      if (here && m.asked && !q.goes && s > q.s - max(11, (w.ride?.v ?? 0) * 1.25)) { q.goes = m.found = true; q.T = 0; if (day === 3) { end = ENDS[(1482 - s) / max(4, w.ride?.v ?? 0) > 1.2 ? 0 : 1]; q.to = E0 + end.long; } }
      if (q.goes && !q.there) run(dt, w); else { a.v = 0; a.tail = max(0, a.tail - dt * 3); a.sits = min(1, a.sits + dt * 2.6); a.rise *= exp(-dt * 6); if (q.there) a.th += wrap((day === 3 ? end.back : H.th(q.s) - 2.55) - a.th) * (1 - exp(-dt * 5)); }
      at3(m.look, a.x, a.y + .22, a.z);
    }});
  // up, a turn on the spot, a hop off the post, then as fast as a small thing can on a wall, slower before the landing
  const run = (dt, w) => {
    q.T += dt; const T = q.T, post = POSTS[day]; a.sits = max(0, a.sits - dt * 6); const left = q.to - q.s, goal = T < .20 ? 0 : min(clampTo((w.ride?.v ?? 6) * .80, 3.4, 9.6), sqrt(2 * 11 * max(0, left)) + .12); a.v += clampTo(goal - a.v, -20 * dt, 17 * dt); q.s = min(q.to, q.s + a.v * dt); on(q.s); const x = P[0], y = P[1], zz = P[2]; on(min(q.s + .30, q.to)); const y1 = P[1]; on(q.s - .30); a.rise = near1(a.rise, (y1 - P[1]) / .6, 1 - exp(-dt * 14));
    if (post && T < .86) { const e = ss(.20, .80, T), u = PLACES[day][0], f = clampTo((T - .22) / .58, 0, 1); skate.way.point(lerp(u, q.s, e), lerp(post.v, post.hop, e), pt); at3(a, pt.x, T < .22 ? post.y : lerp(post.y, y, f * f) + .20 * sin(f * PI) * (1 - f), pt.z); a.rise = 0; } else at3(a, x, y, zz);
    const th = q.s > E0 ? end.th : H.th(q.s); a.way0 = th; a.th += wrap(th - a.th) * (1 - exp(-dt * 13)); a.tail += ((T > .5 && a.v < 4.6 ? 1 : .35) - a.tail) * (1 - exp(-dt * 5)); if (left < .04) { q.there = true; a.v = 0; }
  };
  // rolled up on the deck behind the blanket. It goes where the bike goes
  const sleep = (dt, w) => { const c = cos(bike.th), s = sin(bike.th), i = cos(bike.slope ?? 0), j = sin(bike.slope ?? 0), y = .655, e = -.955, up = y * i - e * j, on = e * i + y * j; z.gone = bike.gone; z.x = bike.x + s * on; z.z = bike.z - c * on; z.y = bike.y + up; z.th = bike.th; z.slope = bike.slope; at3(m.look, z.x, z.y + .12, z.z); if (m.asked && !m.found && m.near && hypot(w.S.x - z.x, w.S.z - z.z) < max(16, (w.ride?.v ?? 0) * 1.8)) { m.found = true; m.woke = 3.6; } m.woke = max(0, (m.woke ?? 0) - dt); z.wake = near1(z.wake, m.woke > 0 ? 1 : 0, 1 - exp(-dt * 3.4)); };
  folk.daily.push(d => m.today(d));
}

/* ---- TWO STRINGS. An old man on the stone stool in the middle of the pavilion plays a two-stringed fiddle and looks up at the trail (src/park/where.js: PAVILION.seat). One hears him from far off, long before one sees him: on the way down between 280 and 300 m, on the way up only for a moment at 345 to 330 m, at the right edge of the view, where the rim of the hill dips. His notes are the sound module's (kind 'fiddle').
   As soon as he has come into sight it counts as found: he looks up, nods and draws one long bow. An answer before that changes nothing ---- */
function fiddler(folk, world, S, add, sound) {
  const seat = PAVILION.seat, look = {seed: 341, tall: .95, wide: .98, old: 1, belly: .25, top: ['vest', 'coal', 'cream'], legs: ['straight', 'gray'], feet: ['sneakers', 'black'], hat: ['flat', 'gray'], hair: ['bald', 'gray'], skin: 2, face: 4, grip: [1, 1]}, p = folk.add(look, {low: 'sit', high: 'fiddle', seat: seat.y - seat.floor + .01, v: .35, kindly: 1, roam: .2, tap: .5, sees: 95, hails: 90}, [erhu()]), hear = sound('fiddle', 'fiddle');
  let beat = 0, bow = 0; const m = add('fiddler', 'park', 290, 120, 312, {spans: {1: [290, 120, 312], [-1]: [338, 322, 440]}, person: p, answer() { m.asked = true; }, today() { folk.place(p, seat.x, seat.z, seat.th, () => seat.floor, seat.floor); at3(hear, p.x, p.y + 1, p.z); at3(m.look, p.x, p.y + 1.05, p.z); }, reset() { bow = 0; m.bowed = false; },
    step(dt, w, s, here, way) { hear.on = here && s > 60 && s < 560; const shows = way > 0 ? s > 286 : s < 346; if (!m.found && m.near && shows) m.found = true; if (m.found && !m.bowed) { m.bowed = true; bow = 1; p.since = 0; } bow = max(0, bow - dt * .35); beat += dt * lerp(1.15, 1.9, ss(0, .4, bow)); p.beat = beat; }});
  folk.daily.push(() => m.today());
}

/* ---- A DISC ACROSS THE WAY. The golfer stands beside the trail (GOLF.tee: on the way up at 2,362 m, left, where the rider sees him from far off) and winds up two and a half seconds before the rider comes to the place where his disc will cross. It floats ahead of him from one side to the other and crosses the trail 2.9 m before the front wheel, a hand's breadth above his head, whatever his speed. On the way up that is just where the last of three rollers throws a rider into the air. The basket stands 24 m further on, on the left.
   answer: only a rise at the right moment counts (from 0.9 s before the disc crosses until 0.35 s after). Then the disc comes into his left hand (thrower.held, thrower.hand), his arm goes out to it (body.greet), and half a second later it sails on ahead into the chains: they ring and swing, the golfer throws up both arms. Any other rise changes nothing, found stays false: the disc glides on and lies down in the grass ---- */
function thrower(folk, world, S, add, none) {
  const Pk = S.road.park, FLY = 1.4, hold = disc(); for (const q of hold.c) q.j0 = q.j1 = 1; const p = folk.add({...LOOKS.thrower, grip: [1, 1]}, {high: 'drive', kindly: 2, v: .4, roam: .2, sees: 60, hails: 9, tt: -1}, [inHand()]), own = p.things, d = folk.beast([hold], UNIT, spins, {far: 130, seesRider: false, spun: 0, roll: 0, pitch: 0, size: 1.3, gone: true, flat: [.13, .13, .5]}), net = folk.beast([basket()], basketRest, swings, {far: 170, seesRider: false, sway: 0, sv: 0, dir: 0, flat: [.36, .36, .4]});
  const q = {part: 'waits', t: 0, u: 0, long: 1, ask: -9, x: 0, y: 0, z: 0, w: null}, A = new Float64Array(12), R = [0, 0, 0], bez = (k, u) => { const v = 1 - u; return v * v * v * A[k] + 3 * v * v * u * A[k + 3] + 3 * v * u * u * A[k + 6] + u * u * u * A[k + 9]; }, curve = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3) => { A[0] = x0; A[1] = y0; A[2] = z0; A[3] = x1; A[4] = y1; A[5] = z1; A[6] = x2; A[7] = y2; A[8] = z2; A[9] = x3; A[10] = y3; A[11] = z3; };
  // the hole as it lies for one way: b = basket, c = the crossing, g = where a missed one lies, f = ahead, r = to the right, h = the direction it crosses in
  let W = 0, X = 0, over = -1, bx, by, bz, cx, cy, cz, gx, gy, gz, fx, fz, rx, rz, hx, hz, clock = 0;
  const lay = way => { if (W === way) return; W = way; const h = GOLF[way], back = way > 0 ? 0 : PI; X = h.cross * way; over = h.over; [bx, bz] = Pk.to(...h.basket); by = Pk.ground(bx, bz); [cx, cz] = Pk.to(h.cross, 0); cy = Pk.ground(cx, cz) + 2.12; [gx, gz] = Pk.to(...h.miss); gy = Pk.ground(gx, gz) + .03; const tc = Pk.th(h.cross) + back; fx = sin(tc); fz = -cos(tc); rx = cos(tc) * over; rz = sin(tc) * over; hx = fx * .94 + rx * .34; hz = fz * .94 + rz * .34; const [px, pz] = Pk.to(...h.tee); p.left = over > 0; folk.place(p, px, pz, Pk.th(h.tee[0]) + back + over * (.30 + PI / 2), Pk.ground); net.x = bx; net.y = by; net.z = bz; d.th = tc; };
  const go = part => { q.part = part; q.t = q.u = 0; }, fly = () => { const u = min(1, q.u); q.x = bez(0, u); q.y = bez(1, u); q.z = bez(2, u); };
  const m = add('thrower', 'park', 2303, 2262, 2330, {spans: {1: [2303, 2262, 2330], [-1]: [2348, 2324, 2392]}, person: p, disc: d, basket: net, held: 0, hand: {x: 0, y: 0, z: 0}, answer() { q.ask = clock; m.asked = true; if (q.part === 'glides' && q.t < .35) take(); },
    today() { const way = W || 1; W = 0; lay(way); }, reset(s, here, way) { lay(way); go('waits'); q.ask = -9; p.tt = -1; p.things = own; p.cheer = 0; d.gone = true; m.held = 0; net.sway = net.sv = 0; clock = 0; },
    step(dt, w, s, here, way) {
      clock += dt; q.t += dt; q.w = w; const x = s * way, v = max(2.5, w.ride?.v ?? 7); if (p.tt >= 0) p.tt += dt; if (p.tt > 5) p.tt = -1; if (net.sway || net.sv) { net.sv += (-net.sway * 62 - net.sv * 1.5) * dt; net.sway += net.sv * dt; if (abs(net.sway) + abs(net.sv) < .002) net.sway = net.sv = 0; }
      if (!here) { m.near = false; return; }
      if (q.part === 'waits') { m.near = m.near && x < X; if (x > X - 2.9 - v * (DISC.go + FLY) && x < X - 6) { go('winds'); p.tt = 0; } at3(m.look, p.x, p.y + 1.25, p.z); return; }
      if (q.part === 'winds') { at3(m.look, p.x, p.y + 1.25, p.z); if (p.tt < DISC.go) return; held(folk, p, R, over * .62, 1.22, .30); curve(R[0], R[1], R[2], R[0] + fx * 5.3 + rx * 1.1, R[1] + .75, R[2] + fz * 5.3 + rz * 1.1, cx - hx * 5.4, cy + .22, cz - hz * 5.4, cx, cy, cz); p.things = none; d.gone = false; go('comes'); }
      if (q.part === 'comes') { const left = max(.12, (X - 2.9 - x) / v), pace = clampTo((1 - q.u) / left, .45, 1.4); q.u += pace * dt; if (q.u >= 1) { curve(cx, cy, cz, cx + hx * 4.6, cy - .06, cz + hz * 4.6, lerp(cx, gx, .78) + fx * .8, gy + 1.0, lerp(cz, gz, .78) + fz * .8, gx, gy, gz); go('glides'); if (clock - q.ask < .9) take(); } fly(); }
      if (q.part === 'glides') { q.u += dt / 1.5 * lerp(1, .75, q.u); fly(); if (q.u >= 1) go('lies'); }
      if (q.part === 'caught') { palm(w); const k = ss(0, .30, q.t); q.x = lerp(q.x, m.hand.x, k); q.y = lerp(q.y, m.hand.y, k); q.z = lerp(q.z, m.hand.z, k); const up = w.body?.hail, far = hypot(bx - w.S.x, bz - w.S.z), soon = q.t > .38 && far < v * 1.3; /* whoever is fast sends it on at once: the basket is only 24 m away */ if (soon || q.t > .85 && (!w.ride.air || q.t > 1.2) && (!up || up.t > .85 || q.t > 1.4)) { const f = min(max(7, w.ride.v * .8), far * .4); m.held = 0; curve(q.x, q.y, q.z, q.x + sin(w.S.th) * f - cos(w.S.th) * 1.5, q.y + .75, q.z - cos(w.S.th) * f - sin(w.S.th) * 1.5, lerp(q.x, bx, .72), by + 1.95, lerp(q.z, bz, .72), bx, by + BASKET.top - .32, bz); q.long = clampTo(hypot(bx - q.x, bz - q.z) / (max(4, w.ride.v) + 9.5), .6, 2.4); go('home'); } }
      if (q.part === 'home') { q.u += dt / q.long; fly(); if (q.u >= .985) { net.sv = 3.4; net.dir = atan2(A[9] - A[6], -(A[11] - A[8])); go('rings'); p.cheer = .001; for (let k = 0; k < 3; k++) { const n = RING[k]; n.x = bx; n.y = by + 1; n.z = bz; w.news.push(n); } } }
      if (q.part === 'rings') { const e = min(1, q.t / .34); q.y = lerp(by + BASKET.top - .32, by + BASKET.tray + .03, e * e); q.x = bx + sin(net.dir) * .11 * e; q.z = bz - cos(net.dir) * .11 * e; p.cheer = ss(0, .28, q.t) * ss(2.6, 1.9, q.t); }
      d.x = q.x; d.y = q.y; d.z = q.z; const calm = q.part === 'lies' || q.part === 'rings' && q.t > .3; if (!calm) d.spun += dt * 21; { const n = 1 - exp(-dt * 6), flies = q.part === 'comes' || q.part === 'glides' || q.part === 'home'; d.roll = near1(d.roll, !flies ? 0 : over * (q.part === 'home' ? -.20 : q.part === 'comes' ? .20 : .34), n); d.pitch = near1(d.pitch, !flies || q.part === 'glides' && q.u > .8 ? 0 : .42, n); } p.gaze = near1(p.gaze, q.part === 'winds' || q.part === 'comes' ? over * .9 : 0, 1 - exp(-dt * 4)); p.blind = q.part === 'winds' || q.part === 'comes' && q.t < .7; m.near = m.near && (q.part === 'comes' || q.part === 'glides');
      if (q.part === 'rings' || q.part === 'home') near2(m.look, bx, by + 1.05, bz, dt); else near2(m.look, q.x, q.y, q.z, dt);
    }});
  const near2 = (o, x, y, z, dt) => { const k = 1 - exp(-dt * 9); o.x += (x - o.x) * k; o.y += (y - o.y) * k; o.z += (z - o.z) * k; }, RING = [0, 1, 2].map(k => ({what: 'stone', note: [2, 5, 7][k], rate: [1.5, 1.9, 2.25][k], x: 0, y: 0, z: 0}));
  const take = () => { go('caught'); m.held = 1; m.found = true; q.w?.body?.greet?.(bx, bz); p.since = -1.2; };
  /** the hand it lands in: his left one if the body tells where that is, else a place beside the bar */
  const palm = w => { const b = w.body, S = w.S, Q = b?.rider?.J; if (Q?.wrist && b.space) { const f = b.rider.arm[0].dir, e = b.group.matrix.elements, o = Q.wrist[0], ok = f.x + f.y + f.z === f.x + f.y + f.z, x = o.x + (ok ? f.x : 0) * .13, y = o.y + (ok ? f.y : 1) * .13 + .02, z = o.z + (ok ? f.z : 0) * .13; m.hand.x = e[0] * x + e[4] * y + e[8] * z + e[12]; m.hand.y = e[1] * x + e[5] * y + e[9] * z + e[13]; m.hand.z = e[2] * x + e[6] * y + e[10] * z + e[14]; } else at3(m.hand, S.x - cos(S.th) * .5 + sin(S.th) * .5, S.y + 1.35, S.z - sin(S.th) * .5 - cos(S.th) * .5); };
  lay(1); folk.daily.push(() => m.today());
}
const inHand = () => { const s = disc(); for (const q of s.c) q.j0 = q.j1 = J.A; return s; }, basketRest = UNIT, swings = a => { put(0, 0, 0, 0); turn(0, 0, 0, 0); put(1, 0, BASKET.top, 0); turn(1, wrap(a.th - a.dir), a.sway * .9, 0); };

/* ---- SMALL SHIPS ON THE LAKE. An old man in a cap stands beside the trail, a box with two levers before him, and looks out over the water. His white ship and those of two friends sail in line along the near shore, leaning in the wind, the way the rider goes. The lake lies higher than the trail, a low bank and a road before it, trees between: so there are three ships, two meters long like the big ones of the club there, and one of them is always just where it can be seen.
   On the way up the rider sees them from 3,096 to 2,982 m to the right ahead, and the old man on the grass between trail and lake at 2,974 m; on the way down from 2,960 to 3,046 m, him at 2,999 m.
   answer: he turns his head to the rider, lifts his cap high and bows a little, and his ship gets a gust. Called too early, he waits with it until the rider is two and a half seconds away ---- */
function sailor(folk, world, S, add) {
  const Pk = S.road.park, look = {...LOOKS.sailor, hat: undefined, hair: ['crop', 'white'], grip: [1, 1]}, p = folk.add(look, {high: 'remote', kindly: 1, v: .3, roam: .1, sees: 34, hails: 16, capped: true, doff: 0, stoop: .05}, [remote()]); p.things.push(folk.solid(looseCap(p, 'navy')));
  // for each way: where he stands and how he is turned, from where to where the rider sees ships and where the first of them sails meanwhile, and where they lie when he comes near
  const SET = {1: {at: [2999.5, -3.8], turned: -1.75, near: [2790, 3400], go: [2925, 3062], ride: [2945, 3045], ship: [3027, 3069], from: 3022}, [-1]: {at: [2974, -7.4], turned: PI + 1.75, near: [2800, 3290], go: [2960, 3130], ride: [3090, 2982], ship: [2991, 2945], from: 3012}};
  const fleet = [[0, 0x7c2f2a, 0xe9e2d2, 0xf1ebdc], [18, 0x2c4560, 0xd9cfb8, 0xb5583a], [37, 0xe6dfcc, 0x3d5a4a, 0xe9c981]].map(([back, ...c], k) => folk.beast([ship(...c)], shipRest, sails, {far: 150, seesRider: false, heel: 0, boom: 0, v: 0, u: 0, gust: 0, back, k, size: 1.92 - .10 * k, gone: true})), y = fleet[0]; let way = null, cap = -1, eye = 0, best = 0, W = 1, Q = SET[1], out = false;
  // the shore's meter that lies best in view from meter s of the trail
  const seen = s => W < 0 ? s > 3076 ? 3046 : 2984 - clampTo((3072 - s) / 87, 0, 1) * 40 : s < 2983 ? 3003 + clampTo((s - 2960) / 20, 0, 1) * 13 : 3044 + clampTo((s - 2992) / 48, 0, 1) * 22;
  const stand = () => { const [x, z] = Pk.to(...Q.at); folk.place(p, x, z, Pk.th(Q.at[0]) + Q.turned, Pk.ground); };
  const m = add('sailor', 'park', 2946, 2880, 3040, {spans: {1: [2946, 2880, 3040], [-1]: [2974, 2968, 3092]}, person: p, ship: y, fleet, answer() { m.asked = true; }, today() { stand(); way ??= course(world, Pk); }, reset(s, here, to) { if (W !== to) { W = to; Q = SET[W]; stand(); } cap = -1; p.doff = 0; eye = 0; out = false; for (const a of fleet) a.gone = true; },
    step(dt, w, s, here) {
      if (!way) return; const run = here && s > Q.near[0] && s < Q.near[1], v = w.ride?.v ?? 7; if (!run) { if (out) { out = false; for (let k = 0; k < 3; k++) fleet[k].gone = true; } return; }
      if (!out) { out = true; for (let k = 0; k < 3; k++) { const a = fleet[k]; a.gone = false; a.u = way.fit(way.mark(Q.from, W) - a.back); a.v = 1; a.heel = W < 0 ? .12 : -.12; a.boom = W < 0 ? .5 : -.3; } m.sx = undefined; }
      const go = s > Q.go[0] && s < Q.go[1], goal = way.mark(lerp(Q.ship[0], Q.ship[1], clampTo((s - Q.ride[0]) / (Q.ride[1] - Q.ride[0]), 0, 1)), W);
      // the wind comes in from the sea: westward they sail close to it, eastward it pushes them from behind, and hull and booms go over to the other side
      for (let k = 0; k < 3; k++) { const a = fleet[k], T = w.t + k * 1.7, gust = .5 + .5 * sin(a.u * .11 + 1) * sin(T * .47); a.gust = max(0, a.gust - dt * .4); const want = go ? clampTo(v * .40 + way.short(goal - a.back - a.u) * .35, 1.0, 4.9) : 1.0; a.v += clampTo(want - a.v, -1.1 * dt, 1.3 * dt); a.u = way.fit(a.u + a.v * dt); way.at(a.u, a, W);
        const west = (way.meter(a.u, W) > 0) === W > 0, heel = west ? -(.08 + .035 * a.v + .06 * gust + .16 * ss(0, .5, a.gust)) : .07 + .028 * a.v + .05 * gust + .14 * ss(0, .5, a.gust), boom = west ? -(.26 + .10 * (1 - gust)) : .62 + .14 * (1 - gust); a.heel = near1(a.heel, heel, 1 - exp(-dt * 1.6)); a.boom = near1(a.boom, boom, 1 - exp(-dt * 1.2)); }
      { const to = seen(s); let e = 1e9; for (let k = 0; k < 3; k++) { const q = abs(way.meter(fleet[k].u, W) - to) - (k === best ? 3 : 0); if (q < e) { e = q; best = k; } } }
      // his eyes are on his ship until the rider comes
      const before = (Q.at[0] - s) * W, g = clampTo(wrap(p.th - atan2(y.x - p.x, -(y.z - p.z))), -1.15, 1.15); p.gaze = near1(p.gaze, g, 1 - exp(-dt * 2)); const far = hypot(w.S.x - p.x, w.S.z - p.z); if (m.asked && cap < 0 && far < max(26, v * 2.7) && before > -6) { cap = 0; m.found = true; y.gust = 1; p.since = 9.5; } if (cap >= 0) { cap = min(1, cap + dt / 3.1); p.doff = cap; p.look = max(p.look, .9 * ss(0, .2, cap) * ss(1, .85, cap)); if (cap >= 1) p.doff = 0; }
      eye = near1(eye, far < max(25, v * 2.6) && before > -2 ? 1 : 0, 1 - exp(-dt * 2.6)); const a = fleet[best], n = 1 - exp(-dt * 3.4); m.sx = near1(m.sx ?? a.x, a.x, n); m.sy = near1(m.sy ?? a.y, a.y, n); m.sz = near1(m.sz ?? a.z, a.z, n); at3(m.look, lerp(m.sx, p.x, eye), lerp(m.sy + .9, p.y + 1.55, eye), lerp(m.sz, p.z, eye));
    }});
  folk.daily.push(() => m.today());
}
/** the ship: hull and mast lean, the booms swing, the white lines grow with its speed */
const sails = (a, t) => { put(0, 0, .012 * sin(t * 1.9 + a.o) - .01, 0); turn(0, .02 * sin(t * .8), .018 * sin(t * 1.5 + a.o) - .004 * a.v, a.heel + .025 * sin(t * 1.1)); hang(1, 0, 0, 0, SHIP.foot[0] - .01); turnOn(1, 0, a.boom, 0, 0); hang(2, 0, 0, 0, SHIP.jib[0]); turnOn(2, 0, a.boom * .8, 0, 0); put(3, 0, 0, 0); turn(3, 0, 0, 0); const k = 3 * 9, w = ss(.8, 3.6, a.v); for (let i = 0; i < 3; i++) { MM[k + i] *= .4 + .6 * w; MM[k + 6 + i] *= max(.02, w); } };
/** their way, a closed line of points half a meter apart: along the near shore to the west, a wide turn, back further out. W = -1: the same line the other way around, so that they sail east along the shore. u = meters sailed on it
 *  mark(s, W) = where on it one is abeam of the trail's meter s     meter(u, W) = the trail's meter abeam of u (0: on the way back)     at(u, o, W) puts o there     fit(u) = the same place within one round     short(du) = the shorter way around */
function course(world, Pk) {
  const lakes = world.park2?.lakes ?? (world.L ? makeLakes(world.L) : null); if (!lakes) return null; const S0 = 2934, S1 = 3084, D = [], wet = (s, d) => { const [x, z] = Pk.to(s, d); return lakes.wet(x, z); }; for (let s = S0; s <= S1; s++) { let d = -8; while (d > -75 && wet(s, d) < 2.0) d -= .25; D.push(d); }
  const far = D.map((_, i) => min(...D.slice(max(0, i - 7), i + 8))), soft = far.map((_, i) => { const L = far.slice(max(0, i - 9), i + 10); return L.reduce((a, b) => a + b) / L.length; }), C = soft.map((d, i) => Pk.to(S0 + i, d)), B = soft.map((d, i) => Pk.to(S0 + i, d - 12)).reverse(), arc = (a, b, k = 9) => { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, r = hypot(b[0] - a[0], b[1] - a[1]) / 2, e0 = atan2(a[1] - mz, a[0] - mx), out = [], c = C.reduce((s, p) => [s[0] + p[0] / C.length, s[1] + p[1] / C.length], [0, 0]), turnTo = sg => [mx + cos(e0 + sg * PI / 2) * r, mz + sin(e0 + sg * PI / 2) * r], f = p => hypot(p[0] - c[0], p[1] - c[1]), sg = f(turnTo(1)) > f(turnTo(-1)) ? 1 : -1; for (let i = 1; i < k; i++) { const e = e0 + sg * PI * i / k; out.push([mx + cos(e) * r, mz + sin(e) * r]); } return out; };
  const L = [...C, ...arc(C.at(-1), B[0]), ...B, ...arc(B.at(-1), C[0])], P = []; let left = 0, out = 0; const mark = new Float32Array(C.length); for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (i < C.length) { mark[i] = P.length; out = P.length; } let u = left; while (u < l) { P.push(lerp(a[0], b[0], u / l), lerp(a[1], b[1], u / l)); u += .5; } left = u - l; }
  const count = P.length / 2, n = count / 2, end = out / 4, A = Float64Array.from(P), y = lakes.level(...C[60]), back = new Float32Array(Math.ceil(count / 2) + 2), g = (i, k) => A[((i % count + count) % count) * 2 + k], fit = u => (u % n + n) % n; for (let i = 0; i < mark.length; i++) for (let k = floor(mark[i] / 4); k <= (i + 1 < mark.length ? mark[i + 1] / 4 : end); k++) back[k] = S0 + i;
  return {n, level: y, fit, short: d => d - n * round(d / n), meter: (u, W) => { const e = W > 0 ? u : fit(n - u); return e > end ? 0 : back[floor(e)]; }, mark: (s, W) => { const e = mark[clampTo(round(s - S0), 0, mark.length - 1)] / 4; return W > 0 ? e : fit(n - e); },
    at(u, o, W) { const f = (W > 0 ? u : n - u) * 2, i = floor(f), k = f - i; o.x = lerp(g(i, 0), g(i + 1, 0), k); o.z = lerp(g(i, 1), g(i + 1, 1), k); o.y = y; const x = g(i + 5, 0) - g(i - 4, 0), z = g(i + 5, 1) - g(i - 4, 1); o.th = atan2(x * W, -z * W); }};
}

/* ---- THREE FRIENDS AND A CLICK OF STEEL. On the gravel court beside the trail at 3,335 m (COURT in src/park/where.js), 30 m away: one throws, and steel clicks twice while the rider comes near: on the way up when he is at 3,402 and at 3,357 m, where the trees let him look over to them, on the way down at 3,292 and 3,331 m. Both times a ball is hit and jumps away. The second friend has fetched a ball that rolled away and stands beside the trail (3,338 m, 4.4 m from its middle).
   answer: the friend beside the trail raises one arm high, the others look over and nod; if no ball is in the air, the next throw begins at once ---- */
function petanque(folk, world, S, add, none) {
  const Pk = S.road.park, C = COURT, ax = [sin(C.th), -cos(C.th)], cr = [cos(C.th), sin(C.th)], N = 6, who = [{seed: 351, tall: .97, wide: 1.05, belly: .7, old: 1, top: ['shirt', 'sky'], legs: ['straight', 'khaki'], feet: ['sneakers', 'brown'], hat: ['flat', 'coal'], hair: ['short', 'white'], beard: .4, skin: 1, face: 5, grip: [0, 1]}, {seed: 352, tall: .92, wide: .92, old: 1, top: ['sweater', 'rust'], legs: ['wide', 'navy'], feet: ['sneakers', 'gray'], hat: ['sun', 'sand'], hair: ['bob', 'gray'], bust: .5, hips: .6, skin: 3, face: 2, grip: [0, 1]}, {seed: 353, tall: 1.0, wide: .98, old: 1, top: ['vest', 'olive', 'cream'], legs: ['straight', 'gray'], feet: ['boots', 'brown'], hair: ['bald', 'gray'], beard: .8, skin: 5, face: 3, grip: [0, 0]}];
  const at = (u, w) => { const x = C.x + ax[0] * u + cr[0] * w, z = C.z + ax[1] * u + cr[1] * w; return [x, Pk.ground(x, z) + .014, z]; },   /* u along the throws, w to their right: the trail's side */
     ball = [boule()], p = [folk.add(who[0], {high: 'throws', kindly: 1, v: .4, roam: .1, sees: 45, hails: 0, tt: -1}, ball), folk.add(who[1], {high: 'throws', kindly: 2, v: .6, roam: .3, sees: 34, hails: 0, waves: 1, high1: 1.9, tt: -1}, ball), folk.add(who[2], {high: 'back', kindly: 1, v: .2, roam: .3, sees: 45, hails: 0, stoop: .06})], own = p[0].things;
  const set = folk.beast([boules(N)], UNIT, a => { for (let k = 0; k <= N; k++) { put(k, a.at[k * 3] - a.x, a.at[k * 3 + 1] - a.y, a.at[k * 3 + 2] - a.z); turn(k, 0, a.rolls[k], 0); } }, {far: 95, seesRider: false, at: new Float64Array((N + 1) * 3), rolls: new Float64Array(N + 1)});
  const FETCH = [3338, 4.4], CLICKS = {1: [3292, 3331, 3340], [-1]: [3402, 3357, 3340]}, LIE = [[2.45, 1.0], [1.6, .35], [3.0, -.5], [.7, -.9], [0, 0], [0, 0], [2.2, .25]], q = {t: 9, k: 0, hit: false, off: false, free: 4},   /* 0 to 3 lie there, 4 and 5 are thrown (until then they are under the ground), 6 is the small one of wood */
     AIM = [[1, [1.6, .35], [.55, -.75]], [0, [2.45, 1.0], [1.2, .7]], [2, [3.0, -.5], [1.1, -.7]]]; const A = [0, 0, 0], B = [0, 0, 0], E = [0, 0, 0], F0 = [0, 0, 0]; let W = 1;
  const lay = () => { for (let k = 0; k <= N; k++) { const [x, y, z] = at(LIE[k][0], LIE[k][1]); set.at[k * 3] = x; set.at[k * 3 + 1] = y + (k === N ? .021 : k > 3 ? -2 : .043); set.at[k * 3 + 2] = z; set.rolls[k] = 0; } }, CLICK = {what: 'stone', note: 7, rate: 2.4, x: 0, y: 0, z: 0, steel: true};
  const throwNow = () => { q.t = 0; q.hit = q.off = false; q.free = 4 + q.k % 2; p[0].tt = 0; p[0].things = own; const g = AIM[q.k % 3], a = at(g[1][0] - .02, g[1][1]), b = at(g[1][0] + g[2][0], g[1][1] + g[2][1]); for (let i = 0; i < 3; i++) { B[i] = a[i]; E[i] = b[i]; F0[i] = set.at[g[0] * 3 + i]; } };
  // she stands half turned to the court and half to him who comes
  const wait = () => { const [x, z] = Pk.to(...FETCH); folk.place(p[1], x, z, Pk.th(FETCH[0]) + PI / 2 + .55 * W, Pk.ground); };
  const m = add('petanque', 'park', 3334, 3300, 3344, {spans: {1: [3334, 3300, 3344], [-1]: [3338, 3332, 3392]}, people: p, balls: set, answer() { m.asked = true; }, today() { const spot = (o, u, d, th) => { const [x, , z] = at(u, d); folk.place(o, x, z, C.th + th, (a, b) => Pk.ground(a, b) + .014); }; spot(p[0], -5.4, .35, -.02); wait(); spot(p[2], 4.7, -.9, PI - .2); const [x, y, z] = at(1, .5); at3(set, x, y, z); m.cx = x; m.cy = y + 1.2; m.cz = z; lay(); }, reset(s, here, way) { if (W !== way) { W = way; wait(); } q.t = 9; q.k = 0; p[0].tt = -1; p[0].things = own; lay(); },
    step(dt, w, s, here, way) {
      if (!here || s < (way > 0 ? 3230 : 3300) || s > (way > 0 ? 3420 : 3470)) return; const v = max(3, w.ride?.v ?? 9), x = s * way, [c0, c1, last] = CLICKS[way]; q.t += dt; if (p[0].tt >= 0) p[0].tt += dt; { const far = v * (BOULE.go + 1.02); if (x < last * way && q.t > 3.1 && (q.k === 0 && x > c0 * way - far || q.k === 1 && x > c1 * way - far)) { throwNow(); q.k++; } }
      // where his eyes go: to her, and to the court while it lies open to him
      { const k = way > 0 ? ss(FETCH[0] - 9, FETCH[0] - 4, s) : ss(3376, 3370, s) * ss(3346, 3352, s), a = p[1]; at3(m.look, lerp(a.x, m.cx, k), lerp(a.y + 1.45, m.cy, k), lerp(a.z, m.cz, k)); }
      const g = AIM[(q.k + 2) % 3], t = q.t - BOULE.go, free = q.free; if (t > 0 && q.t < 9 && q.k) { const T = 1.02, a = set.at, k = free * 3; if (!q.off) { q.off = true; held(folk, p[0], A, -.20, .98, .62); p[0].things = none; }
        if (t < T) { const u = t / T; a[k] = lerp(A[0], B[0], u); a[k + 2] = lerp(A[2], B[2], u); a[k + 1] = lerp(A[1], B[1], u) + 1.55 * 4 * u * (1 - u); set.rolls[free] += dt * 5; } else { if (!q.hit) { q.hit = true; CLICK.x = B[0]; CLICK.y = B[1]; CLICK.z = B[2]; w.news.push(CLICK); } const r = min(1, (t - T) / 1.1), e = 1 - (1 - r) ** 2.4, n = g[0] * 3; a[k] = B[0]; a[k + 1] = B[1]; a[k + 2] = B[2]; a[n] = lerp(F0[0], E[0], e); a[n + 2] = lerp(F0[2], E[2], e); a[n + 1] = lerp(F0[1], E[1], e) + .10 * sin(min(1, r * 2.6) * PI); set.rolls[g[0]] += dt * 14 * (1 - e); if (t > T + 1.15) { q.t = 9; p[0].things = own; p[0].tt = -1; } } }
      if (m.asked && m.near && !m.found) { m.found = true; for (let k = 0; k < 3; k++) p[k].since = -.18 * k; if (q.t >= 9) { throwNow(); q.k++; } }
    }});
  folk.daily.push(() => m.today());
}
