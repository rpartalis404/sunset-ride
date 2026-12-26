// WHEN AND WHERE THE N ROLLS. No drawing here, so tools can send test riders at it.
//   const times = new Timetable(moving, pace)    moving = skate.moving, where the riding rules look for what drives; pace = course.pace, the speed of a quiet ride at every meter
//   times.step(dt, me)                           me = {x: ride meter - RIDE, s, v, a, d}: a meters west, d meters north of the middle of Judah
// One train goes west with the rider: it crosses 43rd Avenue while he comes up the avenue and stands at the island before 44th, where two people wait. When he turns the corner its doors close. It starts beside him, follows his place, never faster than 15 m/s, pulls ahead at the shops and stops at 46th, where he passes it again. Later it comes after him to the crossing at La Playa.
// One goes east: it stands at the corner of 43rd, rings and crosses the avenue in front of him. Then it waits in the loop, its face toward him, and leaves only when he takes his time or is on the beach. So one passes about every two minutes.
// THE RULE THAT NOBODY CAN BE HIT: a train can always stand before it reaches a rider on its track; and as far as it needs for braking, a wall that nobody sees keeps him from turning in front of it.
import {TRACK, RIDE, BEND, trackAt} from './where.js';
import {NOSE, LONG} from './train.js';
const {min, max, abs, sqrt, sign} = Math, FAST = 15, TOWN = 11, SPEEDUP = 1.6, SLOWDOWN = 1.5, HARD = 3.4, CLEAR = 2.4, HALF = 1.33, WALL = 1.47, OFF = -1e6;
// where the front stands. West: at the island before 44th, at 46th, before the crossing at La Playa. East: at 46th, before the corner of 43rd, in the loop. HIDE, YARD: where trains leave the stage in the east and in the south, FROM: behind the corner houses of 43rd
export const ISLE = 1031, STOP = 1310, WAIT = 1497, EASTSTOP = 1237, CORNER = 956, LOOP = 1512.4, HIDE = 690, YARD = 1608, FROM = 895, SHORE = 1700; const WEST = [ISLE, STOP, WAIT], EAST = [EASTSTOP, CORNER];
// where the front of the westbound train would like to be for every place of the rider, both in meters west of 33rd Avenue. It cannot always: it needs time to get going
const WITH = [[945, ISLE], [978, 1038], [1002, 1048], [1026, 1064], [1050, 1087], [1067, 1106], [1100, 1146], [1150, 1206], [1200, 1267], [1240, STOP], [1334, STOP], [1400, 1364], [1470, 1437], [1520, 1482], [1545, WAIT], [9999, WAIT]];
const leg = x => { let k = 0; while (k < WITH.length - 2 && WITH[k + 1][0] < x) k++; return k; }, want = x => { const k = leg(x), a = WITH[k], b = WITH[k + 1]; return a[1] + (b[1] - a[1]) * max(0, min(1, (x - a[0]) / (b[0] - a[0]))); }, rate = x => { const k = leg(x), a = WITH[k], b = WITH[k + 1]; return (b[1] - a[1]) / (b[0] - a[0]); };
const spot = {a: 0, d: 0}, train = way => ({way, on: false, q: 0, v: 0, doors: 0, bell: 0, ring: 0, stood: 0, stop: 0, job: '', since: 0, rang: 99, held: false, brake: 0, parts: [], guard: null});
export class Timetable {
  constructor(moving = [], pace = null) {
    this.west = train(1); this.east = train(-1); this.both = [this.west, this.east]; this.x = 1e9; this.g = 0; this.loose = false; this.slow = 0; this.came = false; this.first = false; this.side = 0; this.vd = 0;
    for (const t of this.both) { for (let k = 0; k < 6; k++) { const o = {s: OFF, side: 0, long: LONG / 12, wide: WALL, high: 3.4, row: 1, kind: 'train', at: 0}; t.parts.push(o); moving.push(o); } t.guard = {s: OFF, side: 0, long: 1, wide: HALF - .1, high: 3.4, row: 1, kind: 'train', at: 0, unseen: true /* a rule, nothing to see: the camera may go through it */}; moving.push(t.guard); }
    this.quiet(pace);
  }
  /** a quiet ride in thought, once: where both trains are for every place of the rider. Whoever appears somewhere finds them just as if he had ridden there */
  quiet(pace) {
    const me = {x: 700, s: 0, v: 0, a: 0, d: 0}, dt = 1 / 30; this.film = []; this.hide(this.west); this.hide(this.east); this.x = me.x; this.came = this.first = false;
    for (let k = 0; k < 9000 && me.x < 1660; k++) { me.v = max(3, pace?.[Math.floor(me.x + RIDE)] ?? 12); me.x += me.v * dt; me.s = me.x + RIDE; me.a = max(945, me.x); me.d = me.x < 945 ? me.x - 945 : min(5.2, (me.x - 960) * .25); this.step(dt, me); const i = Math.floor((me.x - 700) / 5); if (!this.film[i]) this.film[i] = {came: this.came, first: this.first, two: this.both.map(({on, q, v, doors, stood, stop, job, since}) => ({on, q, v, doors, stood, stop, job, since}))}; }
    this.hide(this.west); this.hide(this.east); this.x = 1e9; this.came = this.first = this.loose = false; for (const t of this.both) { t.bell = t.ring = 0; t.rang = 99; t.brake = 0; this.tell(t, me); }
  }
  ringOnce(t = this.west) { if (t.rang < 1.2) return false; t.rang = 0; t.bell++; t.ring++; return true; }
  put(t, q, v, job, stop = 0) { t.on = true; t.q = q; t.v = v; t.job = job; t.stop = stop; t.stood = 0; t.doors = 0; t.since = 0; t.brake = 0; }
  hide(t) { t.on = false; t.v = 0; t.doors = 0; t.since = 0; t.stood = 0; t.job = ''; }
  comes(x) { this.put(this.west, FROM, TOWN, 'with'); this.g = x; this.loose = false; }
  cross(x, v) { this.first = true; this.put(this.east, CORNER, 0, 'run', 1); this.east.doors = 1; this.east.stood = 7.5 - max(0, (min(772, 948 - 11.4 * v) - x) / max(v, 6)); }   // it needs ten seconds until its tail is out of the crossing: for somebody who races it leaves sooner
  /** the rider is on the beach or on the promenade and has not come down Judah: one train waits in the loop with open doors, the other rolls down the street to the end of the line. From then on both go as they do for somebody who sits at the log */
  ashore() { this.slow = 0; this.loose = false; this.came = true; this.x = this.g = SHORE; this.waits(); this.east.stood = 0; this.put(this.west, 1236, TOWN, 'with', 2); }
  waits() { this.first = true; this.put(this.east, LOOP, 0, 'wait'); this.east.stood = 3; this.east.doors = 1; }
  /** everything where it belongs at once, for a rider who appears at x */
  place(x) {
    this.slow = 0; this.loose = false; this.g = x; const f = x < 700 ? null : this.film[min(this.film.length - 1, Math.floor((x - 700) / 5))]; this.came = !!f?.came; this.first = !!f?.first;
    for (let i = 0; i < 2; i++) { const t = this.both[i]; if (!f) { this.hide(t); continue; } const o = f.two[i]; t.on = o.on; t.q = o.q; t.v = o.v; t.doors = o.doors; t.stood = o.stood; t.stop = o.stop; t.job = o.job; t.since = o.since; t.brake = 0; }
  }
  step(dt, me) {
    const {west: w, east: e} = this, x = me.x, v = me.v; if (dt > 1e-4) this.vd += ((me.d - this.side) / dt - this.vd) * min(1, dt * 8); this.side = me.d; if (abs(x - this.x) > 15 + v * dt * 2) { this.vd = 0; this.place(x); } this.x = x; if (dt > .1) dt = .1;
    // whom the train goes with: the rider, or, when he dawdles, a thought that rides on in his place
    if (v < 4) this.slow += dt; else this.slow = 0; if (!this.loose && this.slow > 2.5 && x > 930) this.loose = true; if (this.loose) { this.g += TOWN * dt; if (v > 4 && x >= this.g && x < this.g + 40) this.loose = false; } if (!this.loose) this.g = x;
    if (x < 700) this.came = this.first = false; else if (!this.came && x > 725) { this.came = true; this.comes(x); }
    if (w.on) this.goWest(w, dt, me); else if (this.came && x < 1250) { w.since += dt; if (w.since > 24) { this.put(w, 700, 9, 'with'); this.g = 760; this.loose = true; } }
    // the one that goes east. While the rider is on 43rd nobody sees how it gets from there to the loop; later it comes home over La Playa
    if (e.on) this.goEast(e, dt, me); else if (this.came) { e.since += dt; if (!this.first && x > 712 && x < 830) this.cross(x, v); else if (x > 855 && x < 945) this.waits(); else if (e.since > 26 && (x < 1430 || x > 1650) && (!w.on || w.q < 1440)) this.put(e, YARD, 4.6, 'home'); }
    w.rang += dt; e.rang += dt; this.tell(w, me); this.tell(e, me);
  }
  goWest(t, dt, me) {
    const g = this.g, x = me.x, v = this.loose ? TOWN : me.v, end = WEST[t.stop], to = want(g), e = this.east; let most = !t.stop ? TOWN : to > end - .01 ? FAST : min(FAST, max(0, rate(g) * v + .38 * (to - t.q))); t.since += dt;
    if (t.job === 'leave') { most = 5; if (t.q > BEND + 124) { this.hide(t); return; } }
    else {
      most = min(most, sqrt(2 * SLOWDOWN * max(0, end - t.q))); if (t.q > end - .06) most = 0;
      if (t.stop < 2 && t.q > end - .4 && t.v < .06) { t.stood += dt; const go = t.stop ? t.stood > 3.3 && g > 1323 : t.stood > 2 && g + 1.2 * v > 958; this.door(t, dt, t.stood > .5 && !go); if (go && t.doors === 0) { t.stop++; t.stood = 0; t.bell++; } most = 0; }
      if (t.stop === 2 && t.q > WAIT - .5 && t.v < .06) { t.stood += dt; const go = t.stood > 14 && (x < 1400 || x > 1640) && (!e.on || e.job === 'run' && e.q < 1440); this.door(t, dt, t.stood > .8 && !go); if (go && t.doors === 0) { t.job = 'leave'; t.bell++; } most = 0; }
    }
    if (t.q < 1500) most = min(most, sqrt(20 + 2 * SLOWDOWN * max(0, 1500 - t.q))); else most = min(most, 4.5);
    this.roll(t, dt, most, me);
  }
  goEast(t, dt, me) {
    const x = me.x; let most = t.q > 1500 ? 4.6 : 11; t.since += dt;
    if (t.job === 'home') { const g = t.q - LOOP; most = min(most, sqrt(2 * SLOWDOWN * max(0, g))); if (g < .06) { most = 0; if (t.v < .06) { t.job = 'wait'; t.stood = 0; } } }
    else if (t.job === 'wait') { most = 0; t.stood += dt; const go = x > 960 && x < 1380 && t.stood > 85 || x > 1640 && t.stood > 40; this.door(t, dt, t.stood > .8 && !go); if (go && t.doors === 0) { t.job = 'run'; t.stood = 0; t.bell++; } }
    else if (t.stop < 2) { const g = t.q - EAST[t.stop]; most = min(most, sqrt(2 * SLOWDOWN * max(0, g))); if (g < .06) most = 0; if (g < .4 && t.v < .06) { t.stood += dt; const go = t.stood > 7.5; this.door(t, dt, t.stood > .5 && !go); if (go && t.doors === 0) { t.stop++; t.stood = 0; t.bell++; } most = 0; } }
    if (t.q < HIDE || t.q < 852 && x > 855 && x < 945) { this.hide(t); return; } if (t.q < 966 && t.q > 950 && x < 945 && t.rang > 9) this.ringOnce(t); this.roll(t, dt, most, me);
  }
  door(t, dt, open) { t.doors = max(0, min(1, t.doors + (open ? dt : -dt) / 1.15)); }
  /** one step along the rails, never into somebody who stands or rides on them */
  roll(t, dt, most, me) {
    const k = t.way, gap = (me.a - t.q) * k, off = abs(me.d - k * TRACK), later = abs(me.d + this.vd * .9 - k * TRACK), mine = off < HALF + .5, soon = later < HALF + .5 && gap > 0; let brake = SLOWDOWN; t.held = false;
    if ((mine || soon) && gap > -2 && gap < 90 && me.d > -14) { const r = k < 0 ? me.v : 0, safe = max(0, sqrt(r * r + 2 * HARD * .92 * max(0, gap - CLEAR)) - r); if (safe < most) { most = safe; brake = HARD; if (safe < t.v + 1.5 && t.rang > 4.5) this.ringOnce(t); t.held = true; } }
    const was = t.v; t.v = most > t.v ? min(most, t.v + SPEEDUP * dt) : max(most, t.v - (t.held ? HARD * 1.25 : 1.9) * dt); if (t.v < .02 && most < .02) t.v = 0; if (dt > 1e-4) t.brake += (((was - t.v) / dt > .3 || t.v < .1 ? 1 : 0) - t.brake) * min(1, dt * 9);
    let go = t.v * dt; if (mine && gap > -NOSE && go > gap - 1.3) { go = max(0, gap - 1.3); if (dt > 1e-4) t.v = min(t.v, go / dt); } t.q += k * go;
  }
  /** what the riding rules know of it: six pieces and the wall in front */
  tell(t, me) {
    const k = t.way; if (k < 0 && t.on && abs(t.q - LOOP) < .8) { for (let i = 0; i < 6; i++) t.parts[i].s = OFF; t.guard.s = OFF; const o = t.parts[0]; o.s = 1515.5 + RIDE; o.long = 9.5; o.side = -12.4; o.wide = 11.6; return; }   // while it waits, the whole inside of the bend is closed
    for (let i = 0; i < 6; i++) this.set(t.parts[i], t.on, t.q - k * LONG * (i + .5) / 6, k * TRACK, LONG / 12);
    // the rules let a rider pass on the side on which he already is. Who comes up behind the train while he is still in the middle of the street, right after the corner, belongs on its north side, where his lane is: until he has reached its tail it reaches over the other track for him. Whoever is over there already may stay
    if (k > 0 && t.on && me.a > 930 && t.q < BEND) { const tail = t.q - LONG; if (tail > me.a && tail < me.a + 50 && me.d > -2.2 && me.d < 5) for (const o of t.parts) { o.side = -1.5; o.wide = 4.72; } }
    const gap = (me.a - t.q) * k, mine = abs(me.d - k * TRACK) < HALF + .55; let long = t.on && t.v > .6 ? t.v * t.v / (2 * HARD * .8) + CLEAR : 0; if (mine && gap > -1) long = min(long, gap - 1.6); if (long < .8 || t.q < 951 || t.q > 1492) t.guard.s = OFF; else this.set(t.guard, true, t.q + k * long / 2, k * TRACK, long / 2);
  }
  // east of the corner Judah is what lies to the right when one rides up 43rd Avenue: there a train counts across the way. In the bend each piece is a box around it
  set(o, on, q, d, half) { if (!on || q > BEND + 40) { o.s = OFF; return; } if (q > BEND) { trackAt(sign(d), q, spot); o.s = spot.a + RIDE; o.side = spot.d; o.long = 2.9; o.wide = 2.3; return; } if (q < 945.4) { o.s = 5542 + d; o.side = 945.4 - q; o.long = WALL; o.wide = half; } else { o.s = q + RIDE; o.side = d; o.long = half; o.wide = WALL; } }
}
