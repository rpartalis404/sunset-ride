// THE CONCERT in Kezar Stadium, on a free evening: three hundred people on the grass and four musicians on the stage. They all hear the same tune, but everybody moves to it in his own way: sways, dances barefoot, claps, holds both arms up, sits on a blanket with friends. An open lane leads from the bench to the stage.
//   const concert = makeConcert(world)      concert.update(dt, told), concert.band, concert.crowd
//   world.concert = world.spots.get('concert') = {x, y, z, on, beat (written by the sound: beats so far; null: they keep time by themselves), now (the beat everybody moves to), cheer 0..1 (whoever sets it to 1 lets hands go up; it sinks within three seconds), bubbles [[x, y, z], ...], giver (who holds out a flower at the gate), flower (true once the rider has it, false again on a new ride)}
// The dancers are made with the kit of the street (src/folk): guests.js draws them, poses.js moves them (groove, dance, mat, up, float, claps ...), looks.js dresses them. Nothing is built while riding.
import {rnd, clampTo, lerp, ss} from '../shared/frame.js';
import {Guests} from '../folk/guests.js';
import {Scenes, CUP, MUG, CUP2, GUITAR2} from '../folk/places.js';
import {J, D} from '../folk/body.js';
import {put, turn} from '../folk/bones.js';
import {Solid} from '../folk/solid.js';
import {drums, amp, sticks, guitar, strap} from '../folk/props.js';
import {LOVERS, TINY, PLAYERS, Cast} from './looks.js';
import {KEZAR} from '../rules/grounds.js';
import {has, many} from '../shared/device.js';
import {blanket, picnic, tambourine, bubbleRing, flower, flowerBasket} from './things.js';
const {sin, cos, abs, min, max, hypot, atan2, sqrt, exp, floor, round, PI} = Math, TAU = PI * 2, wrap = a => a - TAU * round(a / TAU);
export const STAGE = {x: 3155, z: -845, wide: 14, deep: 12}, BENCH = [3168.5, -923.4], FIELD = {x0: 3098, x1: 3212, z0: -910, z1: -856.5}, HOW_MANY = many(300, .42), TEMPO = 1.72;
/** everybody beyond the lake is in one group; the first who asks makes it, people.js adds the rest and closes it (ready) */
export const group = world => world.guests ??= new Guests(world, world.folk);

export function makeConcert(world) {
  if (!has('east')) return null;   // light version, another ride: nobody asks for the concert there
  const guests = group(world), S = world.scenesEast ??= new Scenes(guests, world), G = (x, z) => world.meadow.ground(x, z), place = (guests.must = true, {...STAGE, ...world.stage}), floorY = world.stage?.y ?? G(place.x, place.z - place.deep / 2 - 1) + 1.3, cast = new Cast(), crowd = [], front = place.z - place.deep / 2;
  const C = world.concert = {x: place.x, y: floorY + 1.4, z: front + 3, on: true, kind: 'concert', v: 0, beat: null, now: 0, cheer: 0, flower: false, bubbles: [[3160.4, G(3160.4, -908.6) + 1.42, -908.6], [3141, G(3141, -900) + 1.42, -900]]}; world.spots?.set('concert', C);
  const TOWN = [...Array(23).keys()].map(k => S.wear('grown', k)), OLD = [0, 1, 2, 3, 4, 5].map(k => S.wear('old', k)), KIDS = [0, 1, 2, 3, 4, 5].map(k => S.wear('kid', k)), ALL = [...LOVERS, ...LOVERS, ...TOWN, ...OLD], long = q => /poncho|coat|dress/.test(q.top[0]), beat = p => { p.beat = C.now; };
  let n = 0; const r = k => rnd(n * 17.3 + k), toStage = (x, z) => atan2(place.x + (r(3) - .5) * 5 - x, z - front);
  /** somebody at (x, z) who looks at the stage, a little beside it */
  const add = (q, x, z, pose, props = [], turned = 0) => { n++; const p = guests.add(q, {low: 'groove', high: 'easy', kindly: 1, sees: 0, hails: 0, swing: lerp(.45, 1.2, r(1)), late: (r(2) - .5) * .22, per: r(4) < .3 ? 2 : 4, roam: .35, each: beat, o: r(5) * TAU, v: r(6), ...pose}, props); p.glad = 99; guests.place(p, x, z, toStage(x, z) + turned, G); p.x0 = x; p.z0 = z; p.th0 = p.th; crowd.push(p); return p; };

  /* ---- the ground they have: not on the lane from the bench to the stage, not into each other ---- */
  const lane = (x, z) => { const k = clampTo((z - BENCH[1]) / (front - BENCH[1]), 0, 1); return abs(x - lerp(BENCH[0], place.x, k)) - lerp(1.6, 3.9, k); }, taken = [], free = (x, z, r, gap) => x - r > FIELD.x0 && x + r < FIELD.x1 && z - r > FIELD.z0 && z + r < FIELD.z1 && lane(x, z) > r + .35 && taken.every(q => hypot(q[0] - x, q[1] - z) > q[2] + r + gap);
  const [gx0, gx1, gz0] = KEZAR.field, onGrass = (x, z) => x > gx0 + 1.6 && x < gx1 - 1.6 && z > gz0 + 1.6;   /* nobody spreads a blanket on the running track */
  for (const [x, , z] of C.bubbles) taken.push([x, z, 1.5]);
  const HIGH = q => { const k = r(11), a = long(q); return a && q.top[0] !== 'dress' ? k < .5 ? ['easy'] : k < .75 ? ['pockets'] : ['claps', {v: 0}] : k < .20 ? ['easy'] : k < .30 ? ['pockets'] : k < .38 ? ['crossed'] : k < .47 ? ['cup', {}, [r(12) < .5 ? CUP : CUP2]] : k < .64 ? ['up'] : k < .79 ? ['claps'] : k < .88 ? ['fist'] : k < .95 ? ['float', {swing: .7}] : ['hips']; };
  const stands = (x, z, seed, turned = 0, not) => { const q = cast.pick(ALL, x, z, seed, not), [high, more = {}, props = []] = HIGH(q); return add(high === 'cup' ? {...q, grip: [0, 1]} : q, x, z, {high, ...more, kindly: 1}, props, turned); };
  const dancer = (x, z, seed) => { const q = cast.pick(LOVERS, x, z, seed, q => /poncho|coat/.test(q.top[0])), k = r(21), high = k < .38 ? 'float' : k < .72 ? 'up' : k < .86 ? 'claps' : 'easy'; return add(q, x, z, {low: 'dance', high, swing: lerp(.8, 1.25, r(22)), wander: .30 + .25 * r(23), spin: r(24) < .55 ? (r(25) < .5 ? -1 : 1) * lerp(.06, .26, r(26)) : 0, gazeUp: -.12 * r(27)}); };
  const COLORS = [[0xa8542f, 'stripe'], [0x3f6b70, 'stripe'], [0xb98a3a, 'check'], [0x7c3f48, 'stripe'], [0x8b9a7c, 'check'], [0x35526d, 'check'], [0xc9b48e, 'print'], [0x6c5270, 'stripe']];
  /** friends on a blanket */
  const friends = (x, z, seed) => { const th = toStage(x, z) + (r(31) - .5) * .7, [c, look] = COLORS[seed % COLORS.length], wide = 1.75, deep = 1.45, m = 2 + floor(r(32) * 3), cc = cos(th), q = sin(th), at = (u, v) => [x - cc * u + q * v, z - q * u - cc * v]; guests.still(blanket(G, x, z, th, wide + (m > 3 ? .7 : 0), deep + .35, c, look, seed), x, z, 120);
    for (let k = 0; k < m; k++) { const u = (k - (m - 1) / 2) * (m > 3 ? .66 : .72), v = -.25 + .28 * r(40 + k) - .2 * abs(k - (m - 1) / 2), [X, Z] = at(u, v), w = r(50 + k), spec = cast.pick(ALL, X, Z, seed * 7 + k, long); if (w < .42) add(w < .10 ? {...spec, grip: [0, 1]} : spec, X, Z, {low: 'mat', high: w < .10 ? 'cup' : w < .2 ? 'claps' : w < .27 ? 'up' : 'easy', seat: .03, v: r(60 + k), roam: .6}, w < .10 ? [MUG] : [], (r(70 + k) - .5) * .5); else if (w < .75) add(spec, X, Z, {low: 'sit', high: w < .6 ? 'knees' : 'hug', seat: .03, v: .35 * r(61 + k), tap: r(62 + k) < .5 ? .86 : 0, roam: .6}, [], (r(70 + k) - .5) * .6); else add(spec, X, Z, {low: 'sit', high: 'back', seat: .03, v: .7, roam: .6, gazeUp: -.05}, [], (r(70 + k) - .5) * .5); }
    if (seed % 3 === 0) { const [X, Z] = at(wide / 2 - .15, .52); guests.still(picnic(X, G(X, Z) + .02, Z, seed), X, Z, 45); } };
  /** two who hold each other and sway as one */
  const couple = (x, z, seed) => { const th = toStage(x, z), c = cos(th), q = sin(th), w = .225, a = cast.pick(ALL, x, z, seed, q => /poncho/.test(q.top[0])), b = cast.pick(ALL, x, z, seed + 50, q => q === a || /poncho/.test(q.top[0])), o = r(81) * TAU, late = (r(82) - .5) * .2, A = add(a, x - c * w, z - q * w, {high: 'hug2', side: -1, apart: w * 2, hold: 1.34, o, late, per: 4, swing: .75, twist: -.06}), B = add(b, x + c * w, z + q * w, {high: 'hug2', side: 1, apart: w * 2, hold: 1.02, o, late, per: 4, swing: .75, twist: .06, gaze: r(83) < .4 ? .35 : 0}); A.th = B.th = th; A.per = B.per = 4; };
  /** a child on the shoulders of a grown-up */
  const shoulders = (x, z, seed) => { const a = cast.pick(ALL, x, z, seed, q => /poncho|dress/.test(q.top[0]) || q.hat || /afro/.test(q.hair[0])), A = add(a, x, z, {high: 'carries', swing: .5, per: 4}), B = add(TINY[seed % TINY.length], x, z, {low: 'perch', high: r(91) < .6 ? 'up' : 'claps', swing: 1, per: 4, v: 0}); A.carries = B; B.late = A.late; };

  /* ---- those who frame the view from the bench: friends on blankets along the lane, others further to the side ---- */
  for (let tries = 0, m = 0; tries < 900 && m < 15; tries++) { const u = rnd(tries * 4.7 + 3), v = rnd(tries * 6.1 + 5), k = rnd(tries * 9.7 + 1), z = lerp(-907.5, -886, v), out = 1.6 + 13 * u, x = lerp(BENCH[0], place.x, (z - BENCH[1]) / (front - BENCH[1])) + (tries & 1 ? 1 : -1) * (out + 1.6), seed = 20000 + tries; n = seed; if (out < 5.5 || k < .4) { if (!free(x, z, 1.35, .6) || !onGrass(x, z)) continue; taken.push([x, z, 1.35]); friends(x, z, seed); } else if (k < .62) { if (!free(x, z, .55, .7)) continue; taken.push([x, z, .55]); couple(x, z, seed); } else if (k < .80) { if (!free(x, z, .85, .6)) continue; taken.push([x, z, .85]); dancer(x, z, seed); } else { if (!free(x, z, .8, .6)) continue; taken.push([x, z, .8]); for (let i = 0; i < 3; i++) { const a = rnd(seed) * TAU + i / 3 * TAU; stands(x + cos(a) * .6, z + sin(a) * .6, seed * 3 + i, (rnd(seed + i) - .5) * .7); } } m++; }
  /* ---- groups with holes between them: close together before the stage, wide apart at the back and at the sides ---- */
  for (let tries = 0; tries < 9000 && crowd.length < HOW_MANY; tries++) {
    const u = rnd(tries * 3.1 + 7), v = rnd(tries * 5.7 + 11), k = rnd(tries * 7.9 + 13), x = lerp(FIELD.x0, FIELD.x1, u), back = 53 * v ** 1.25, z = FIELD.z1 - .6 - back, side = (x - lerp(place.x, BENCH[0], back / 66)) / lerp(23, 30, min(1, back / 40)); if (rnd(tries * 11.3 + 17) > exp(-side * side) + .012) continue;
    const loose = lerp(.18, 1.5, ss(3, 44, back)) + .9 * ss(.8, 1.6, abs(side)), kind = back < 13 ? k < .46 ? 'some' : k < .72 ? 'one' : k < .88 ? 'two' : 'high' : back < 30 ? k < .30 ? 'some' : k < .50 ? 'one' : k < .66 ? 'two' : k < .74 ? 'high' : 'sit' : k < .22 ? 'some' : k < .36 ? 'one' : k < .50 ? 'two' : k < .56 ? 'high' : 'sit', seed = tries + 1; n = seed;
    if (kind === 'sit') { if (!free(x, z, 1.35, loose) || !onGrass(x, z)) continue; taken.push([x, z, 1.35]); friends(x, z, seed); }
    else if (kind === 'one') { if (!free(x, z, .85, loose * .8)) continue; taken.push([x, z, .85]); dancer(x, z, seed); }
    else if (kind === 'two') { if (!free(x, z, .55, loose)) continue; taken.push([x, z, .55]); couple(x, z, seed); }
    else if (kind === 'high') { if (!free(x, z, .45, loose) || crowd.filter(p => p.carries).length > 6) continue; taken.push([x, z, .45]); shoulders(x, z, seed); }
    else { const m = 2 + floor(rnd(seed * 3 + 1) * 4), R0 = .34 + .30 * sqrt(m); if (!free(x, z, R0 + .1, loose)) continue; taken.push([x, z, R0 + .1]); const a0 = rnd(seed * 5) * TAU; for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU + .3 * rnd(seed + i), R1 = m < 3 ? .42 : R0 * (.82 + .2 * rnd(seed * 9 + i)), X = x + cos(a) * R1, Z = z + sin(a) * R1; stands(X, Z, seed * 13 + i, (rnd(seed * 3 + i) - .5) * .6); } }
  }
  /* ---- at the edge of the track: they look at the stage too, but turn their heads when a bike comes by; some wave ---- */
  const edge = []; for (let i = 0; i < 13; i++) { n = 900 + i; const x = 3108 + i * 3.6 + 1.6 * r(1), z = -908.6 + .8 * r(2); if (lane(x, z) < .8 || taken.some(q => hypot(q[0] - x, q[1] - z) < q[2] + .7)) continue; const p = stands(x, z, 7000 + i, (r(3) - .5) * .8, q => /poncho/.test(q.top[0])); Object.assign(p, {sees: 17, hails: 11, kindly: i % 3 === 0 ? 2 : 1, swing: .5}); edge.push(p); }

  /* ---- soap bubbles: one at the edge of the grass, in the middle of the view from the bench, with a child that reaches for them, one in the crowd ---- */
  C.bubbles.forEach(([x, y, z], i) => { n = 950 + i; const p = add(LOVERS[i ? 27 : 9], x, z, {low: 'stand', high: 'blows', side: 1, kindly: 1, sees: i ? 0 : 16, roam: .2}, [bubbleRing()], i ? .6 : PI * .62); p.o = i * .4; if (!i) { const k = add(KIDS[0], x + 1.2, z - .35, {low: 'dance', high: 'up', wander: .28, swing: 1.1, sees: 14}, [], 1.6); k.each = null; } });

  /* ---- the four on the stage, they look north over the crowd ---- */
  const north = 0, on = (o, u, v, turned = 0) => { o.x = place.x - u; o.z = front + 3.6 + v; o.y = floorY; o.th = north - turned; o.ground = () => floorY; return o; }, whole = () => { put(0, 0, 0, 0); turn(0, 0, 0, 0); }, UNIT = new Float64Array(93), plays = (spec, pose, props) => guests.add(spec, {kindly: 0, sees: 0, waves: 0, busy: 1, roam: .3, each: beat, per: 4, ...pose}, props), gear = (thing, u, v, turned) => on(guests.beast([thing], UNIT, whole, {seesRider: false, far: 200}), u, v, turned);
  const band = {drummer: on(plays(PLAYERS.drummer, {low: 'sit', high: 'drums', seat: .50}, [sticks()]), 0, 3.95), bass: on(plays(PLAYERS.bass, {low: 'groove', high: 'bass', swing: .7, o: .4}, [guitar(0x4a2f22, 1)]), 2.5, .7, .14), lead: on(plays(PLAYERS.lead, {low: 'groove', high: 'guitar', swing: 1.0, o: 2.1}, [guitar(0xb9603a)]), -.9, -.5, -.05), second: on(plays(PLAYERS.second, {low: 'groove', high: 'guitar', swing: .8, o: 4.0}, [guitar(0x3f6b70)]), -3.1, .6, -.2)};
  const kit = gear(drums(new Solid(), 0x3f6b70), 0, 3.95), rise = world.stage?.riser ?? 0; for (const o of [kit, band.drummer]) { o.y = floorY + rise; o.ground = () => floorY + rise; } if (!world.stage) { gear(amp(new Solid()), 2.9, 3.0, .15); gear(amp(new Solid(), 0x3a2f28, 0x8f8672), -2.6, 3.0, -.15); }
  for (const [k, lift, c] of [['bass', .12, 0x241c18], ['lead', .20, 0xb9603a], ['second', .20, 0xd8b04a]]) band[k].things.push(guests.solid(strap(band[k], lift, c))); for (const p of Object.values(band)) p.shows = 90;

  /* ---- at the gate of the stadium: a flower for the rider ---- */
  const way = world.east.way, pt = {}, AT = 2549, SIDE = -2.2; way.point(AT, SIDE, pt); n = 980; const giver = guests.add(LOVERS[1], {low: 'stand', high: 'offers', side: -1, kindly: 1, sees: 40, hails: 0, v: .3, each: beat, gives: 0, has: 1}, [flower(), flowerBasket()]); guests.place(giver, pt.x, pt.z, pt.th + PI * .80, G); giver.shows = 60; C.giver = giver;
  const rule = {s: -999, side: 0, long: .3, wide: .28, high: 1.7, kind: 'person', thin: true, at: 0}; (world.east.moving ??= []).push(rule); let last = -1e9;
  const gate = (dt, w) => { const s = w.S.s, d = w.S.d, v = w.ride?.v ?? 0, gap = AT - s; rule.s = abs(gap) < 70 ? AT : -999; rule.side = SIDE; if (abs(s - last) > 30) { giver.has = 1; C.flower = false; giver.gives = 0; } const goal = giver.has > .5 && gap > -1.2 && gap < max(16, 2.6 * v) ? 1 : 0; giver.gives += clampTo(goal - giver.gives, -dt * 1.2, dt * 2.2); if (giver.has > .5 && last < AT && s >= AT - .15 && s - last < 6 && abs(d - SIDE) < 2.4) { giver.has = 0; C.flower = true; } last = s; };

  /* ---- time goes on, a trick is cheered ---- */
  let heard = null, tempo = TEMPO, seen = 0;
  const tick = (dt, w) => {
    const told = C.beat; if (told !== null && heard !== null && dt > 1e-4 && told > heard && told - heard < 1) tempo += ((told - heard) / dt - tempo) * (1 - exp(-dt * 2)); if (told === null) tempo += (TEMPO - tempo) * (1 - exp(-dt)); heard = told; C.now += dt * tempo; if (told !== null) { let e = told - C.now; e -= 4 * round(e / 4); C.now += e * (1 - exp(-dt * 1.6)); }   // the crowd slides into the time of the tune, it never jumps
    const s = w.S.s, x = w.S.x, z = w.S.z, news = w.news; gate(dt, w);
    if (s > 2604 && news) for (let i = 0; i < news.length; i++) { const k = news[i].what; if (k !== 'style' && k !== 'rise' && k !== 'land') continue; if (k === 'land' && !((news[i].air ?? 0) > .4 || abs(news[i].spin ?? 0) > 120)) continue; C.cheer = max(C.cheer, k === 'style' ? 1 : .7); break; }
    if (C.cheer > seen + .15 && s > 2560) for (let j = 0; j < crowd.length; j++) { const p = crowd[j], d = hypot(p.x - x, p.z - z); if (d > 48 || p.glad < 2.4 || p.low === 'perch' && p.high === 'up' || rnd(j * 7 + round(s)) > lerp(.95, .25, d / 48)) continue; p.glad = -.35 * rnd(j * 3 + 1) - d * .006; }
    seen = C.cheer = max(0, C.cheer - dt / 3);
  };
  guests.must = false; guests.others.push(tick); return {band, crowd, edge, giver, guests, update(dt, told) { guests.update(dt, told); }};
}
