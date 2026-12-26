// THE DOG, white with brown patches and a blue collar. One small story in four short scenes, the same on every evening; in between it is not to be seen:
//   1 the skater  on Judah Street, the last block before 44th Avenue: it dozes in front of a house on his right, hears the wheels, runs along on the sidewalk for twenty meters, barks, and stops at the corner
//   2 the log     it sits beside the south end and looks at the sea, so one sees it from the crest of the dune. It turns its head when somebody comes, stands up, one soft bark, and then sits down at his other side and stays sitting: lying down the log would hide it
//   3 the surfer  it sits beside him at a piece of driftwood, runs along to the edge of the water, one bark, and goes back to sit on the dry sand
//   4 the bike    it sits beside it, jumps up when the wheels begin to roll and gallops along over the dune and onto the promenade, on the side of the sea. Then it lets him go: one bark, and it sits down and looks after him
//   makeDog(folk, world, S, add, sound)   called by moments.js. folk.moments.barks (1) and folk.moments.dog (4) are small wonders too; who.log.show(names) says whether it waits at the log (2)
// Three beasts of the same shape: they are never near each other. Nothing is built, no object made while riding.
import {lerp, ss, clampTo, W, D3, westOf, northOf} from '../shared/frame.js';
import {JUDAH} from '../world/land.js';
import {LOG, driftwood} from '../shore/things.js';
import {START} from '../rules/sea.js';
import {dogRest, dogFree, loose, G} from './animals.js';
const {sin, cos, abs, min, max, hypot, atan2, sqrt, exp, round, PI} = Math, TAU = PI * 2, wrap = a => a - TAU * round(a / TAU), to1 = (v, to, step) => v + clampTo(to - v, -step, step);

export function makeDog(folk, world, S, add, sound) {
  const Ju = S.road.judah, {skate, park, glade, shore} = world, sea = atan2(D3[0], -D3[1]), bark = sound('the dog', 'dog'), pt = {}, shape = S.pup(0, 2, 0x3f6b70, true);
  const pup = far => { const a = folk.beast([shape], dogRest(0), dogFree, loose({build: 0, size: 1.15, collar: G.collar, joy: .9, pant: 0, far, dog: true, flat: [.25, .56, .60], eyeUp: .62})); a.up = 1; a.woof = 0; a.gone = true; return a; };
  const stand = (a, x, z, th) => { a.x = x; a.z = z; a.y = a.ground(x, z); a.th = th; a.v = a.hop = a.air = a.nose = a.flag = a.woof = 0; a.lost = true; };
  const woof = (a, loud = 1) => { a.woof = 1; bark.loud = loud; bark.ring++; }, voice = (a, dt, near) => { a.woof = max(0, a.woof - dt * 4.5); a.bark = sin(min(1, a.woof) * PI); if (a.woof > 0 && near) { bark.on = true; bark.x = a.x; bark.y = a.y + .5; bark.z = a.z; } };
  const faces = (a, th, dt, most = 3.4) => { a.th += clampTo(wrap(th - a.th) * 6, -most, most) * dt; }, toward = (a, R) => atan2(R.x - a.x, -(R.z - a.z));
  /** on foot to (x, z), at most `most` meters a second, and there it turns to th. true when it stands there */
  const walk = (a, dt, x, z, th, most) => {
    const ex = x - a.x, ez = z - a.z, e = hypot(ex, ez), there = e < (a.v > .3 ? .10 : .16), dir = there ? th : atan2(ex, -ez), off = wrap(dir - a.th), rate = 3.4 + a.v * .6; a.th += clampTo(off * 8, -rate, rate) * dt;
    const goal = there ? 0 : min(most, sqrt(6 * e)) * max(.1, cos(off)); a.v += clampTo(goal - a.v, -12 * dt, 7 * dt); if (a.v < .02 && goal < .05) a.v = 0; const go = min(e, a.v * dt); a.x += sin(a.th) * go; a.z -= cos(a.th) * go; a.y = a.ground(a.x, a.z); return there && abs(off) < .3;
  };

  /* ---- 1. THE SKATER: Judah Street, the right sidewalk, 5,594 to 5,623 m ---- */
  const A = pup(150), DOOR = [5594, 10.7], CORNER = 5623, WHEN = [.7, 1.6], lane = s => lerp(10.7, 9.9, ss(5611, 5618, s)) + .6 * ss(5620.6, 5622.8, s), one = {part: 'lies', s: 0, d: 0, vd: 0, T: 0, t: 0, n: 0, ran: 0, last: false}; A.ground = Ju.ground;
  const rule = {s: -999, side: 0, long: .5, wide: .25, high: .95, kind: 'person', thin: true, at: 0}; skate.moving?.push(rule);   // for the board and the camera it is somebody on foot: both keep clear of it
  const first = add('barks', 'street', 5612, 5560, 5660, {beast: A,
    reset() { one.part = 'lies'; one.s = DOOR[0]; one.d = DOOR[1]; one.vd = one.T = one.t = one.n = one.ran = 0; one.last = false; skate.way.point(one.s, one.d, pt); stand(A, pt.x, pt.z, pt.th - 1.0); A.lies = A.dozes = 1; A.sits = 0; },
    step(dt, w, s, here, way) {
      bark.on = false; const R = w.S; A.gone = !here || way < 0 || abs(s - CORNER) > 175; if (A.gone) { rule.s = -999; return; } const v = w.ride?.v ?? 0, gap = one.s - s, side = R.d ?? 0, dist = hypot(R.x - A.x, R.z - A.z), left = CORNER - one.s; one.T += dt; let goal = 0, turn = null, d = one.d;
      const ahead = side > 8.5 ? 6 : clampTo((one.d - side + .95) / .40 - 4.9, 2.5, 14), more = gap - ahead;   /* how far in front of him the picture shows it clear of his back; nearer when he rides along the curb */
      if (one.part === 'lies') { const hears = gap < max(56, 4.4 * v) && gap > -6; A.dozes = to1(A.dozes, hears ? 0 : 1, dt * 2.4); A.wags = hears ? .8 : .1; if (hears && gap < max(29, 2.5 * v)) { one.part = 'waits'; woof(A); } }
      // up, and it lets him come near. Then along the sidewalk beside him, faster and faster until it is as fast as he is (or as a dog can be), and he passes it at the corner
      if (one.part === 'waits') { turn = pt.th - .9; if (more < min(v, 12) * .66 + max(0, v - 12) * .9) { one.part = 'runs'; one.T = 0; } }
      if (one.part !== 'lies') A.lies = max(0, A.lies - dt * 2.8); if (one.part === 'runs') { d = lane(one.s) + (side > 8.5 ? .5 * ss(5620.6, 5622.8, one.s) : 0); goal = A.lies > .4 ? 0 : min(12.5, max(2.2, v - 3 * sqrt(max(0, more)) + max(0, -more) * 1.2), sqrt(20 * max(0, left)) + .05); one.ran += A.v * dt; if (one.ran > 9) first.found = true; if (one.n < 2 && one.T > WHEN[one.n] && left > .8) { one.n++; woof(A); } if (left < .1) { one.part = 'stands'; one.t = 0; } }
      if (one.part === 'stands') { one.t += dt; const wall = pt.th - PI / 2; turn = wall + clampTo(wrap(toward(A, R) - wall), -1.35, 1.35); if (!one.last && (gap < 1.5 || one.t > 1.6)) { one.last = true; woof(A); } if (s > CORNER + 17 || one.t > 7) one.part = 'sits'; }
      if (one.part === 'sits') turn = pt.th - .5; A.sits = to1(A.sits, one.part === 'sits' && A.v < .2 ? 1 : 0, dt * 2.2);
      const runs = one.part === 'runs'; A.flag = to1(A.flag, runs || one.part === 'stands' || one.part === 'waits' ? 1 : 0, dt * 3); A.glance = runs ? .75 * ss(-.1, .7, sin(one.T * 3.4)) : 1; if (one.part !== 'lies') A.wags = runs ? .55 : 1.25; A.pant = one.ran > 4 ? 1 : 0;
      A.v += clampTo(goal - A.v, -14 * dt, 9 * dt); if (A.v < .02 && goal < .06) A.v = 0; one.s = min(CORNER, one.s + A.v * dt); const most = .5 + A.v * .42; one.vd = clampTo(one.vd + clampTo((d - one.d) * 4 - one.vd, -8 * dt, 8 * dt), -most, most); if (A.v < .1 && abs(d - one.d) < .1) one.vd = 0; one.d += one.vd * dt;
      rule.s = one.s; rule.side = one.d; skate.way.point(one.s, one.d, pt); A.x = pt.x; A.z = pt.z; A.y = A.ground(A.x, A.z); if (turn !== null) faces(A, turn, dt); else if (runs) A.th += wrap(pt.th + atan2(one.vd, max(A.v, 1)) - A.th) * (1 - exp(-dt * 7)); voice(A, dt, dist < 90);
      first.look.x = A.x; first.look.y = A.y + .45; first.look.z = A.z; first.near = first.near && one.part !== 'sits' && gap < 48;
    }});

  /* ---- 2 and 4. THE LOG, and from there along with THE BIKE ---- */
  const B = pup(150), log = folk.who.log.dog = {beast: B, here: false, ground: null}, SPOT = Ju.to(LOG.a + 1.9, 191.2 - JUDAH), SEAT = Ju.to(LOG.a + .90, 193.30 - JUDAH), two = {part: 'waits', t: 0, T: 0, said: false}; let trail = false; B.ground = (x, z) => { if (!trail) return (log.ground ?? Ju.ground)(x, z); const y = glade.ground(x, z), w = ss(5786, 5796, four.s); return w > 0 && world.beach?.ground ? lerp(y, max(y, world.beach.ground(x, z)), w) : y; };
  const rest = () => { Object.assign(two, {part: 'waits', t: 0, said: false}); stand(B, SPOT[0], SPOT[1], sea + .1); B.sits = 1; B.lies = B.dozes = B.glance = B.pant = 0; };
  const atTheLog = (dt, w, R, dist) => {
    const sits = w.ride?.mode === 'log' ? w.ride.log : null, v = w.ride?.v ?? 0; two.T += dt; two.t += dt; B.v = min(B.v, 2);
    if (two.part === 'waits') { const comes = dist < max(26, 2.6 * v); B.glance = to1(B.glance, comes ? 1 : 0, dt * 2); B.wags = comes ? 1.2 : .2; if (sits || dist < 13) { two.part = 'greets'; two.t = 0; } }
    else if (two.part === 'greets') { B.glance = 1; B.wags = 1.3; if (B.sits < .5) faces(B, toward(B, R), dt, 2.4); if (two.t > .75 && !two.said) { two.said = true; woof(B, .4); } if (sits && sits.t > sits.off + sits.walk + .8) { two.part = 'joins'; two.t = 0; } else if (!sits && dist > 40) rest(); }
    else if (two.part === 'joins') { B.wags = 1; if (walk(B, dt, SEAT[0], SEAT[1], sea + .15, 1.1)) { two.part = 'sits'; two.t = 0; } }
    else { faces(B, sea + .15, dt, 1.6); B.v = 0; B.wags = .55; B.glance = ss(.35, .7, sin(two.T * .55 + 1)); if (!sits && dist > 25) rest(); }   /* the eyes go out to sea, and now and then up to him */
    B.sits = to1(B.sits, two.part === 'sits' || two.part === 'waits' ? 1 : 0, dt * 1.7); B.lies = to1(B.lies, 0, dt * 2.4); B.dozes = to1(B.dozes, 0, dt * 2); B.flag = to1(B.flag, two.part === 'greets' ? .8 : 0, dt * 2); voice(B, dt, dist < 60);
  };
  const four = {part: 'beside', s: 0, d: 0, vd: 0, T: 0, t: 0, ran: 0, still: 0, leap: -1, said: false, rose: false}, half = s => park.half[clampTo(round(s), 0, park.n - 1)], END = 5804;
  const beside = () => { Object.assign(four, {part: 'beside', s: END - .28, d: .88, vd: 0, T: 0, t: 0, ran: 0, still: 0, leap: -1, said: false, rose: false}); park.way.point(four.s, four.d, pt); stand(B, pt.x, pt.z, pt.th + PI + 1.55); B.sits = B.glance = 1; B.lies = B.dozes = 0; B.wags = .8; B.pant = 0; };
  const atTheBike = (dt, w, s, R, dist) => {
    const v = w.ride?.v ?? 0, gap = s - four.s; if (four.part !== 'beside' && s > END - 2.5 && v < .3) beside(); four.T += dt; let goal = 0, d = four.d, turn = null, brake = 17;
    if (four.part === 'beside' && v > .3) { four.part = 'runs'; four.T = 0; four.leap = -.12; }
    // beside his front wheel where there is room, behind him where there is none, and never closer than an arm: it looks where he goes. Its fastest is 17 m/s; whoever is faster leaves it behind
    if (four.part === 'runs') {
      const h = half(four.s), edge = h + .34, me = R.d ?? 0, room = edge - me > .98, ahead = room ? 1.25 + .65 * sin(four.T * .55) + .25 * sin(four.T * 1.4) : -2.1; four.ran += v > .6 ? dt : 0; d = room || gap > 1.1 ? min(edge, max(max(me, -.6) + 1.14, half(s) > 2.4 ? 1.5 : .9)) : min(edge, me + .42); goal = clampTo(v + (ahead - gap) * 1.3, 0, 17.4); if (four.ran * v > 60 || four.ran > 4) four_.found = true;
      four.still = v < .35 ? four.still + dt : 0; if (four.still > .3) { goal = 0; if (B.v < .25) turn = toward(B, R); } if (!four.rose && four.T > .8 && dist < 9) for (let i = 0; i < w.news.length; i++) { const n = w.news[i].what; if (n === 'rise' || n === 'hop' || n === 'style') { four.rose = true; four.leap = 0; woof(B); break; } }
      if (four.ran > 8 && four.s < 5722 || four.ran > 14 || four.ran > 3.5 && gap < -6) { four.part = 'lets go'; four.t = 0; }
    }
    // it falls back, stops at his side of the promenade, one bark, and sits down
    if (four.part === 'lets go') { brake = 5.5; d = four.s < 5728 ? 2.7 : half(four.s) + .5; if (B.v < .1) { four.t += dt; turn = toward(B, R); if (four.t > .25 && !four.said) { four.said = true; woof(B); } } }
    if (four.leap > -1) { four.leap += dt; const u = four.leap / .50; if (u > 0 && u < 1) { B.hop = (four.rose ? .50 : .30) * 4 * u * (1 - u); B.air = sin(u * PI) * (B.v > 2 ? 1 : .5); B.nose = cos(u * PI) * (B.v > 2 ? 1 : .6); } else { B.hop = B.air = B.nose = 0; if (u >= 1) four.leap = -1; } }
    B.v += clampTo(goal - B.v, -brake * dt, 12 * dt); if (B.v < .02 && goal < .05) B.v = 0; four.s = clampTo(four.s - B.v * dt, 26, END); const most = .6 + B.v * .42; four.vd = clampTo(four.vd + clampTo((d - four.d) * 5 - four.vd, -9 * dt, 9 * dt), -most, most); if (B.v < .1) four.vd = 0; four.d += four.vd * dt;
    park.way.point(four.s, four.d, pt); B.x = pt.x; B.z = pt.z; B.y = B.ground(B.x, B.z); if (turn !== null) faces(B, turn, dt); else if (four.part !== 'beside' && B.v > .15) B.th += wrap(pt.th + PI - atan2(four.vd, max(B.v, 1)) - B.th) * (1 - exp(-dt * 9));
    const run = four.part === 'runs'; B.sits = to1(B.sits, four.part === 'beside' || four.part === 'lets go' && four.t > .9 || four.still > 1.2 ? 1 : 0, dt * (run ? 5 : 2)); B.glance = run && four.still < .3 ? .7 * ss(.2, .8, sin(four.T * 1.9 + .8)) : 1; B.wags = run ? .7 : 1; B.pant = four.ran > 3 ? 1 : 0; B.flag = to1(B.flag, four.leap >= 0 || B.woof > 0 ? 1 : 0, dt * 4); voice(B, dt, dist < 90);
  };
  const four_ = add('dog', 'park', 5700, 5680, 5806, {beast: B, spans: {1: [5700, 5680, 5806], [-1]: [5700, 5680, 5806]}, state: four,
    reset(s, here, way, place) { trail = place === 'park'; if (trail) { if (s > END - 45) beside(); else four.part = 'gone'; } else rest(); if (C) wait(); },
    step(dt, w, s, here, way) {
      const R = w.S, dist = hypot(R.x - B.x, R.z - B.z); if (trail !== here) four_.reset(s, here, way, w.place); B.gone = dist > 170 && !here || (here ? four.part === 'gone' || dist > 170 : !log.here); if (!B.gone) { if (here) atTheBike(dt, w, s, R, dist); else atTheLog(dt, w, R, dist); }
      four_.look.x = B.x; four_.look.y = B.y + .5 + B.hop; four_.look.z = B.z; four_.near = here && !B.gone && dist < 24 && (four.part !== 'lets go' || four.t < .5); if (C) atTheSea(dt, w, R);
    }});

  /* ---- 3. THE SURFER: the sand in front of the Dutch Windmill. u: meters from where he sits toward the sea, v: to his right ---- */
  const line = shore?.line(START), at = (u, v) => W(line - 9 + u, START + v, 0), C = shore ? pup(130) : null, three = {part: 'sits', t: 0, said: false}, PLACE = C && at(-.55, -.95), EDGE = C && at(7.4, -2.9), BACK = C && at(1.2, -5.6);
  const wait = () => { Object.assign(three, {part: 'sits', t: 0, said: false}); stand(C, PLACE[0], PLACE[2], sea + .12); C.sits = C.glance = 1; C.lies = C.dozes = 0; C.wags = .8; };
  const atTheSea = (dt, w, R) => {
    const dist = hypot(R.x - C.x, R.z - C.z), part = w.ride?.part; C.gone = w.place !== 'sea' || dist > 170; if (C.gone) return; three.t += dt; if (part === 'sand' && three.part !== 'sits') wait();
    if (three.part === 'sits') { if (part && part !== 'sand' && three.t > .1) { three.part = 'goes'; three.t = 0; } }
    else if (three.part === 'goes') { if (three.t > .7 && walk(C, dt, EDGE[0], EDGE[2], sea + .2, 2.4)) { three.part = 'looks'; three.t = 0; } }
    else if (three.part === 'looks') { C.v = 0; faces(C, sea + clampTo(wrap(toward(C, R) - sea), -.7, .7), dt, 2.2); if (!three.said && westOf(R.x, R.z) > line - 1.2) { three.said = true; woof(C, .8); three.t = 0; } if (three.said && three.t > 2.2) three.part = 'back'; }
    else if (walk(C, dt, BACK[0], BACK[2], sea - .1, 1.6)) { three.part = 'stays'; three.t = 9; C.v = 0; }   /* out of the foam again: it waits on the dry sand */
    C.sits = to1(C.sits, three.part === 'sits' || three.part === 'stays' ? 1 : 0, dt * 2.4); C.flag = to1(C.flag, three.part === 'looks' && C.sits < .5 ? 1 : 0, dt * 2.5); C.wags = three.part === 'goes' ? .6 : 1; C.glance = three.part === 'sits' ? .35 + .65 * ss(-.2, .5, sin(three.t * .7 + 1.4)) : 1; voice(C, dt, dist < 70);
  };
  if (C) C.ground = (x, z) => shore.at(westOf(x, z), northOf(x, z));
  // the driftwood it sits at: a short bent trunk with the stub of a branch, half sunk into the sand behind it. Only in the page: Node has no materials
  if (C && typeof document !== 'undefined') { const D = driftwood(), p = (u, v, up, r) => { const q = at(u, v); return [q[0], shore.at(line - 9 + u, START + v) + up, q[2], r]; }; D.trunk([p(-1.16, -1.90, .035, .040), p(-1.22, -1.66, .050, .058), p(-1.33, -1.38, .050, .066), p(-1.40, -1.12, .056, .056), p(-1.52, -.88, .085, .036), p(-1.58, -.76, .115, .016)], {sides: 8, seed: 61, rough: .13}); D.trunk([p(-1.38, -1.50, .08, .026), p(-1.29, -1.53, .16, .021), p(-1.25, -1.60, .225, .010)], {sides: 6, seed: 62, rough: .12}); D.done('driftwood of the dog').userData.max = 90; }
}
