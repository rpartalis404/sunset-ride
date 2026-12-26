// CARS THAT DRIVE, few and gentle: how they move. No drawing here (that is fleet.js), so src/folk/check.mjs can send wild riders at them.
//   const traffic = makeTraffic(folk, world); traffic.update(dt, w)      before every picture; w as in src/main.js
//   traffic.cars     fixed objects made once: {on, kind 0 sedan 1 suv 2 cyclist, x, y, z, th, slope, v, roll, steer, dive, head, tail, brake, shows 0..1}
// Every car comes out of an avenue far ahead, where houses hide it, and leaves behind the rider or around a corner: nothing appears or vanishes in view.
// THE RULE THAT NOBODY CAN BE HIT: a car knows how far the rider could come toward it while it brakes. It is always slow enough to stand before they meet; next to a rider it creeps, and with a rider in its lane it stands.
// What is on the road is written into skate.moving, so the riding rules steer around it as they do around parked cars.
import {rnd, D3, N3, bendAt, westOf, northOf, clampTo} from '../shared/frame.js';
import {JUDAH, SUNSET, NINETEENTH, RA} from '../world/land.js';
const {sqrt, abs, min, max, sin, cos, atan2, floor, PI} = Math;
export const SIZE = [{long: 2.25, wide: .92, high: 1.45, tire: .35}, {long: 2.30, wide: .95, high: 1.74, tire: .39}, {long: .92, wide: .36, high: 1.72, tire: .34}];
const SIX = [1.9, 5.2, 8.5], FOUR = [2.9, 6.5], BOTH = [1, -1];   // the lanes of 19th Avenue and of Sunset Boulevard, and the two sides of a crossing
const N = 18, EAST = -2.2, WEST = 2.2, JEAST = JUDAH - 4.9, BIKE = -4.67, BAR = 14.6, STOPS = new Set([17, 18, 20, 21, 22, 23, 24, 25, 27, 28, 29, 30, 31, 32, 33, 34, 35, 38, 39, 40, 41, 42, 43]), BRAKE = 2.6, HARD = 7.5, OFF = -999;
/** what is ahead of a car that drives with speed v toward a rider who comes at speed r: the gap it needs to be standing before they meet */
const needs = (v, r, brake) => v * v / (2 * brake) + r * (v / brake + .25) + 1.2;
export function makeTraffic(folk, world) {
  const {land, skate} = world, course = skate, at = m => m > 100 ? 2 : 0, list = land.T.aves.filter(q => parseInt(q[1]) > 0).map(q => ({a: q[0], n: parseInt(q[1]), feet: [[], [], [], []], ride: [0, 0], stopK: STOPS.has(parseInt(q[1])), stopJ: land.T.stops.some(t => Math.abs(t[0] - q[0]) < 4 && Math.abs(t[1] - JUDAH) < 3 && t[2] === 'EB')})), wideOne = {a: SUNSET, n: 336, feet: [[], [], [], []], ride: [0, 0]}, S0 = 4389.2, S1 = 4596.6, last = list.at(-1).a, spot = {x: 0, y: 0, z: 0, on: false, kind: 'car', v: 0}; world.spots?.set('car', spot);
  // who crosses an avenue on foot, and on which side (0 south, 1 north of Kirkham, 2 and 3 of Judah): cars wait for them
  for (const p of folk?.people ?? []) if (p.track && !p.gone) { const m = p.mid; let long = 0; for (let k = 2; k < m.length; k += 2) long += sqrt((m[k] - m[k - 2]) ** 2 + (m[k + 1] - m[k - 1]) ** 2); p.foot = long / (m.length / 2) * p.pace; for (let k = 0; k < m.length; k += 2) { const a = westOf(m[k], m[k + 1]), d = northOf(m[k], m[k + 1]); for (const q of [...list, wideOne]) if (abs(a - q.a) < (q === wideOne ? 12 : 5)) { const J = abs(d - JUDAH) < 16 ? 2 : abs(d) < 16 ? 0 : -1; if (J < 0) continue; const L = q.feet[J + (d > (J ? JUDAH : 0) ? 1 : 0)]; if (!L.includes(p)) L.push(p); } } }
  const over = folk?.crossings ?? [];   // the ones who cross Kirkham itself (cross.js)
  /** does somebody cross between a0 and a1? A car ahead of the rider turns off before that place, or it would stand there and hide them */
  const crossing = (a0, a1) => { for (let i = 0; i < over.length; i++) if (over[i].a > a0 && over[i].a < a1) return true; return false; };
  /** is somebody on foot on the crosswalk of avenue v on that side, or will he be there within so many seconds? a: where the car crosses it */
  const walked = (v, mid, side, a, seconds) => { const L = v.feet[at(mid) + (side > 0 ? 1 : 0)]; for (let k = 0; k < L.length; k++) if (abs(westOf(L[k].x, L[k].z) - a) < 2.9 + L[k].foot * seconds) return true; return false; };
  const cars = Array.from({length: N}, (_, i) => ({i, on: false, job: '', kind: i === N - 1 ? 2 : rnd(i * 7 + 3) < .55 ? 0 : 1, paint: i, x: 0, y: -99, z: 0, th: 0, slope: 0, v: 0, acc: 0, roll: 0, steer: 0, dive: 0, head: 0, tail: 0, brake: 0, shows: 1, a: 0, d: 0, ca: 0, cd: 0, ua: 0, ud: 0, wa: 0, wd: 0, r: 0, bend: 1, q: 0, turnTo: 0, stand: false, far: false, mid: 0, row: 0, late: 0, dir: 0, fa: 0, fd: 0, turning: 0, give: 0, room: 0, lean: 0, hold: 0, waits: 0, passed: 0, n: 0, lane: 0, ave: null, side: 1, out: false, speed: 9, rule: {s: OFF, side: 0, long: 2.3, wide: .95, high: 1.5, kind: 'car', at: 0}}));
  if (skate.moving) for (const c of cars) { const z = SIZE[c.kind]; Object.assign(c.rule, {long: z.long + .15, wide: z.wide, high: z.high}); skate.moving.push(c.rule); }
  // the N on Judah writes itself into the same list: nobody drives over the rails while it is near
  const rails = (skate.moving ?? []).filter(q => q.kind === 'train'), train = a => { for (let i = 0; i < rails.length; i++) if (rails[i].s > -900 && abs(rails[i].s - S1 - a) < rails[i].long + 42) return true; return false; };
  let turn = 0, chance = 1, before = OFF, nextCar = 1, nextBike = 14, nextLead = 25, road = '', clock = 0; const dice = () => rnd(chance++ * 13 + 5);
  const free = () => { for (let i = 0; i < N - 1; i++) if (!cars[i].on) return fresh(cars[i]); return null; };
  /** a path: straight along u to the corner (ca, cd), a quarter turn of radius r, straight on along w. q = meters since the turn began. bend: length of the turn */
  const send = (c, ca, cd, ua, ud, wa, wd, r, q, v) => { c.on = true; c.ca = ca; c.cd = cd; c.ua = ua; c.ud = ud; c.wa = wa; c.wd = wd; c.r = r; c.bend = r ? r * PI / 2 : 0; c.q = q; c.v = v; c.hold = c.waits = 0; c.passed = OFF; c.out = false; c.acc = c.steer = c.dive = c.brake = c.give = c.room = c.lean = 0; where(c); };
  const fresh = c => { c.speed = c.kind === 2 ? 4.6 : 8.2 + 1.8 * dice(); if (c.kind < 2) c.paint = floor(dice() * 97); c.turnTo = 0; c.n = 0; c.mid = 0; c.row = 0; return c; };
  const where = c => {
    const {q, r, bend} = c; let a, d, fa, fd; if (!r) { a = c.ca + c.ua * q; d = c.cd + c.ud * q; fa = c.ua; fd = c.ud; } else if (q <= 0) { a = c.ca + c.ua * (q - r); d = c.cd + c.ud * (q - r); fa = c.ua; fd = c.ud; } else if (q < bend) { const f = q / r, s = sin(f), k = cos(f); a = c.ca - c.ua * r + c.wa * r + (-c.wa * k + c.ua * s) * r; d = c.cd - c.ud * r + c.wd * r + (-c.wd * k + c.ud * s) * r; fa = c.ua * k + c.wa * s; fd = c.ud * k + c.wd * s; } else { const e = r + q - bend; a = c.ca + c.wa * e; d = c.cd + c.wd * e; fa = c.wa; fd = c.wd; }
    if (c.give) d -= c.give; const D = d + bendAt(a), x = a * D3[0] + D * N3[0], z = a * D3[1] + D * N3[1], fx = fa * D3[0] + fd * N3[0], fz = fa * D3[1] + fd * N3[1]; c.a = a; c.d = d; c.x = x; c.z = z; c.th = atan2(fx, -fz) + c.lean; c.fa = fa; c.fd = fd; const e = c.kind === 2 ? .55 : 1.39, y0 = land.ground(a - fa * e, d - fd * e), y1 = land.ground(a + fa * e, d + fd * e); c.y = (y0 + y1) / 2; c.slope = atan2(y1 - y0, 2 * e);
    const turning = r && q > -1.2 && q < bend - 1 ? 1 : 0; c.turning = turning;
  };
  /* ---- how each of them enters ---- */
  // do houses hide the avenue until one is close? Not at 19th, which is wide, and not at 37th, behind the open green of Sunset Boulevard
  const hides = q => abs(q.a - NINETEENTH) > 3 && q.n !== 37;
  const near = (a, d, r) => { for (const c of cars) if (c.on && abs(c.a - a) < r && abs(c.d - d) < 8) return true; return false; };
  /** out of an avenue between lo and hi meters west of a, onto the lane that leads east toward the rider. J: on Judah */
  const oncoming = (me, lo, hi, J) => { let v = null, k = 0; for (const q of list) if (q.a > me + lo && q.a < me + hi && (!J || q.a > 1000) && hides(q)) if (dice() < 1 / ++k) v = q; if (!v) return false; const c = free(), lane = J ? JEAST : EAST; if (!c || near(v.a, lane, 40)) return false; const north = !J && v.n !== 27 && dice() < .5;   // 27th: there the band plays, and nothing may stand in the view
     c.job = 'road'; c.n = v.n; c.lane = lane; if (north) send(c, v.a + 2, lane, 0, -1, -1, 0, 5, -30, 7); else send(c, v.a - 2, lane, 0, 1, -1, 0, 4, -30, 7); c.dir = -1; c.ave = v; c.side = north ? 1 : -1; c.mid = J ? JUDAH : 0; return true; };
  /** already on the road, somewhere ahead: only right after the picture has changed as a whole */
  const already = (a, dir, lane) => { const c = free(); if (!c) return; c.job = 'road'; c.lane = lane; send(c, a, lane, dir, 0, dir, 0, 0, 0, 8); c.dir = dir; c.ave = null; };
  /** one that goes the same way, far ahead */
  const leader = me => { let v = null; for (const q of list) if (q.a > me + 120 && q.a < me + 215 && q.a < 700 && hides(q)) { v = q; break; } const c = v && !crossing(v.a, v.a + 96) && free(); if (!c || near(v.a, WEST, 45)) return false; c.job = 'road'; c.lane = WEST; send(c, v.a + 2, WEST, 0, -1, 1, 0, 4, -26, 7); c.dir = 1; c.ave = v; c.side = 1; return true; };
  /** one that waits at the stop bar of an avenue until the rider has gone by. row: 1 the second in line. rolls: it only just arrives */
  const waiting = (v, side, off, row, rolls, J) => { const c = free(); if (!c) return null; const m = J ? JUDAH : 0; c.job = 'wait'; c.lane = 0; c.ave = v; c.side = side; send(c, v.a + side * off, m + side * (BAR + row * 6.3), 0, -side, 0, -side, 0, rolls ? -rolls : 0, rolls ? 6 : 0); c.dir = 0; c.row = row; c.mid = m; c.far = rolls > 0; c.late = .4 + dice() * 1.4 + row * .8; return c; };
  const cyclist = (me, J) => { const c = cars[N - 1]; let v = null; for (const q of list) if (q.a > me + 130 && q.a < me + 260 && (!J || q.a > 1000) && hides(q)) { v = q; break; } if (!v) return false; const lane = J ? JUDAH - 5.6 : BIKE; fresh(c); c.job = 'road'; c.n = v.n; c.lane = lane; send(c, v.a - 3.6, lane, 0, 1, -1, 0, 3, -22, 4.4); c.dir = -1; c.ave = v; c.side = -1; c.mid = J ? JUDAH : 0; return true; };
  /* ---- one car, one moment ---- */
  const drive = (c, dt, A, D, V, J, lit) => {
    const z = SIZE[c.kind], chased = c.dir > 0 && c.a - A > 0 && c.a - A < 30 + V * 2; let most = chased ? max(c.speed, min(17, V + 1.6)) : c.speed, brake = BRAKE; const inRoad = c.job === 'road' && c.q >= c.bend && c.dir;
    if (c.turning) most = min(most, c.kind === 2 ? 3 : 4.4); else if (c.r && c.q < 0) most = min(most, sqrt(19 + 2 * BRAKE * -c.q));
    // out of an avenue: to its bar, a breath, then on when nobody crosses on foot, no car comes and the rider is far away or gone
    if (c.job === 'road' && c.ave && c.q < 0) { const bar = abs(c.d - c.mid) - BAR; if (bar > -.5) { const g = c.ave.a - A, close = g > -14 && g < (c.side > 0 ? max(88, V * 6.2) : 34 + V * 3.6); if (c.hold < 1.1 || close || walked(c.ave, c.mid, c.side, c.a, 2.6) || near2(c) || crossed(c)) most = min(most, bar < .15 ? 0 : sqrt(2 * BRAKE * bar)); if (bar < .4 && c.v < .3) c.hold += dt; } }
    // turning into his street: as long as he is coming and near, it stands, wherever it is
    if (c.job === 'road' && c.ave && c.q < c.bend && A - c.ave.a < 7) { const far = sqrt((A - c.a) ** 2 + (D + c.mid - c.d) ** 2) - 3.5, law = HARD * .7 * max(0, far) / (V + c.v + .1); if (law < c.v + .6 && abs(c.d - c.mid) < BAR + 1) { most = min(most, law < 1 ? 0 : law); if (law < c.v) brake = HARD; } }
    // the one that waits for the rider: it rolls up when he can see it, stands, and goes on behind his back
    if (c.job === 'wait' && !c.out) { most = c.q >= -.05 || c.far && c.ave.a - A > 64 ? 0 : min(most, sqrt(2 * 1.9 * -c.q)); if (c.far && c.ave.a - A <= 64) c.far = false; const past = A - c.ave.a; if (past > 15 && past < 400) { c.passed = c.passed === OFF ? 0 : c.passed + dt; if (c.passed > c.late && !(c.mid && train(c.a)) && !walked(c.ave, c.mid, c.side, c.a, 2.6) && !walked(c.ave, c.mid, -c.side, c.a, 6.2) && !near3(c)) c.out = true; } }
    if (c.out && c.job === 'wait') { const g = 2 * BAR - 6.9 - 1.2 - c.q; if (g > -1 && walked(c.ave, c.mid, -c.side, c.a, 2 + max(0, g) / 4.5)) most = min(most, g < .2 ? 0 : sqrt(2 * 3 * g)); }
    if (inRoad) {
      // the signs: stand, look, and let the rider go first
      let v = null, gap = 1e9; if (c.kind < 2) for (let i = 0; i < list.length; i++) { const q = list[i]; if (!(J ? q.stopJ : q.stopK) || c.n === q.n) continue; const g = (q.a - c.dir * (RA + 4.6 + z.long) - c.a) * c.dir; if (g > -.6 && g < gap) { gap = g; v = q; } }
      if (v && gap < 60) { const toMe = v.a - A, soon = c.dir < 0 && toMe > -10 && toMe < 14 + V * 3.6 && V > .4; if (gap > .25 || c.hold < 1.3 || soon) most = min(most, gap < .25 ? 0 : sqrt(2 * 2.2 * gap)); if (gap < .6 && c.v < .3) c.hold += dt; if (c.hold >= 1.3 && !soon && gap <= .3) { c.n = v.n; c.hold = 0; } }
      // somebody crosses the street on foot: it stands before the crosswalk, unless it is long gone before he comes
      for (let i = 0; i < over.length; i++) { const q = over[i]; if (!q.on || J) continue; const g = (q.a - c.a) * c.dir - z.long - 2.1; if (g < -2.4 || g > 60) continue; const side = (q.d - c.d) * -q.from, gone = side > 2.4, reach = (-side - 1.5) / q.v; if (gone || (g + 2 * z.long + 3.4) / max(c.v, 1) < reach - 2.2) continue; most = min(most, g < .3 ? 0 : sqrt(2 * 2.5 * g)); if (g < c.v * c.v / 6) brake = HARD; }
      // whoever drives in front, in the same lane
      for (let i = 0; i < N; i++) { const o = cars[i]; if (o === c || !o.on || o.lane !== c.lane || o.dir !== c.dir || abs(o.d - c.d) > 1.5) continue; const g = (o.a - c.a) * c.dir - 6.4; if (g > -5 && g < 60) most = min(most, g < 0 ? 0 : sqrt(2 * 2 * g) + o.v * .4); }
      // the rider. along: meters from the car's nose to him, off: meters between their sides
      const along = (A - c.a) * c.dir - z.long - .45, off = abs(D - (J ? c.d - JUDAH : c.d)) - z.wide - .35, meets = c.dir < 0 ? V : 0, far = max(1, V / 11);   // far: the rider may come at 25 m/s, so everything begins earlier
      if (along > -2 * z.long - (c.dir < 0 ? 1.5 : .3) && along < 70 * far) {
        if (along < 45 * far) most = min(most, c.kind === 2 ? 4 : c.dir < 0 ? 6.4 : 20);
        // he can come across at .6 of his speed, and he can come head-on: whichever takes him longer is the time this car has to stand still
        const swing = max(0, off - .25) / (max(V, 3) * .6), headOn = max(0, along - 1.5) / (V + c.v + .1), law = HARD * max(swing, headOn * .7); if (law < c.v + .6) { most = min(most, law); if (law < c.v) brake = HARD; }
        if (off < 1.25 || off - max(0, along) * .10 < .7) { const ok = along - needs(c.v, meets, HARD); if (along < 16 + meets * 2.2 || ok < 3) { most = 0; brake = HARD; } else most = min(most, max(0, (along - 5 - meets * 1.6) * .5)); }
        if (c.dir < 0 && c.kind < 2 && along < 40 * far) c.room = off < 3.6 ? .85 : off < 4.6 ? .4 : 0;      // and it makes room, as far as the parked cars let it
      } else c.room = 0;
      // it catches up with nobody: a car ahead turns off to the right in good time
      if (c.dir > 0) { const lead = c.a - A; if (lead > 0 && !c.turnTo) for (const q of list) if (q.a - 2 - c.a > 9) { if (q.a - 2 - c.a < 60 && q.a - A > 62 && (lead < max(88, V * 7) || crossing(q.a, q.a + 96))) { c.turnTo = q.a; c.ave = q; c.n = q.n; } break; } if (c.turnTo) { c.stand = walked(c.ave, 0, 1, c.turnTo - 2, 3); const g = c.turnTo - 2 - 4 - c.a; if (g < 9 && c.stand) most = min(most, sqrt(2 * 2.4 * max(0, g - .4))); if (g < 40) most = min(most, sqrt(19 + 2 * 2.2 * max(0, g))); if (g <= 0) { if (lead > 24 + 2.8 * V) { send(c, c.turnTo - 2, WEST, 1, 0, 0, 1, 4, -g, c.v); c.job = 'leave'; c.dir = 0; } c.turnTo = 0; } } }
    }
    const want = max(0, most), was = c.v; c.v = want > c.v ? min(want, c.v + (c.kind === 2 ? .9 : chased ? 3 : 1.7) * dt) : max(want, c.v - (brake === HARD ? HARD : 3.4) * dt); const acc = dt > 1e-5 ? (c.v - was) / dt : 0, k = 1 - Math.exp(-dt * 5); c.acc += (acc - c.acc) * k; c.dive += (clampTo(-c.acc * .0065, -.016, .026) - c.dive) * k; c.brake += ((acc < -.5 || c.v < .25 ? 1 : 0) - c.brake) * (1 - Math.exp(-dt * 14)); const m = c.v * dt, aside = clampTo((c.room - c.give) * 1.4, -.7, .7) * min(1, c.v / 3) * dt; c.give += aside; c.lean = m > 1e-4 ? c.lean + (aside / m - c.lean) * k : c.lean * (1 - k); c.q += m; c.roll += m / z.tire; where(c); c.steer += ((c.turning ? (c.wa * c.ud - c.wd * c.ua) * .42 : 0) - c.steer) * (1 - Math.exp(-dt * 4)); c.head = lit; c.tail = lit;
    // gone: behind the rider's back, or far up an avenue
    const back = A - c.a; if (c.job === 'road' && c.dir < 0 && back > 120 || c.dir > 0 && back > 90 || c.job === 'leave' && abs(c.d) > 58 || c.out && c.q > 74 || abs(c.a - A) > 420) c.on = false;
  };
  // somebody crosses the street right beside the avenue this car comes out of
  const crossed = c => { for (let i = 0; i < over.length; i++) if (over[i].state > 1 && over[i].d * over[i].from > -9 && abs(over[i].a - c.ave.a) < 12) return true; return false; };
  const near2 = c => { for (const o of cars) if (o !== c && o.on && o.lane === c.lane && o.dir === c.dir && o.q >= o.bend && (o.a - c.ave.a) * -c.dir > -3 && (o.a - c.ave.a) * -c.dir < 26) return true; return false; }, near3 = c => { for (const o of cars) if (o !== c && o.on && o.dir && abs(o.d - c.mid) < 7 && abs(o.a - c.a) < 30 && o.v > .3) return true; return false; };

  return {cars, bike: cars[N - 1], spot, SIZE,
    /** forget everybody and fill the road ahead as if it had been going on for a while */
    begin(A, J, K) {
      for (const c of cars) { c.on = false; c.turnTo = 0; c.rule.s = OFF; } turn++; nextCar = 9 + 9 * dice(); nextBike = 30 + 40 * dice(); nextLead = 26 + 30 * dice(); if (!J && !K) return;
      if (K) { already(A + 105 + 70 * dice(), -1, EAST); const a = A + 175 + 40 * dice(); if (A < 640 && dice() < .6 && !crossing(a - 6, a + 104)) already(a, 1, WEST); } else if (A < 1330) already(A + 80 + 60 * dice(), -1, JEAST);
    },
    update(dt, w) {
      const S = w.S; if (!S || w.place && w.place !== 'street') { for (const c of cars) { c.on = false; c.rule.s = OFF; } spot.on = false; before = OFF; return; }
      const s = S.s, V = w.ride?.v ?? 8, J = s > 5350, K = s > 2560 && s < 5345, A = J ? s - S1 : s < 5345 ? s - S0 : 945, D = J || K ? S.d : 9, lit = w.lit ?? 1; clock += dt; dt = min(dt, .1); const zone = J ? 'J' : K ? 'K' : ''; if (abs(s - before) > 30 + V * dt * 2 || zone !== road) { const jump = abs(s - before) > 30 + V * dt * 2; road = zone; if (jump) this.begin(A, J, K); } before = s;
      if (K || J) {
        // the crossings ahead: some have a car waiting, the two wide ones have a whole row. They are set down so far ahead (on Judah: before he turns the corner) that nobody sees it happen
        for (let k = 0; k < list.length; k++) { const v = list[k], g = v.a - A; if (g < 20 || g > (J ? 640 : 318) || (J ? v.a > last - 30 : v.a < -1530) || v.ride[J ? 1 : 0] === turn) continue; v.ride[J ? 1 : 0] = turn; if (abs(v.a - NINETEENTH) < 3) { if (K) for (const o of SIX) for (const e of BOTH) waiting(v, e, o, 0, 0, false); if (K) { waiting(v, 1, 5.2, 1, 0, false); waiting(v, -1, 1.9, 1, 0, false); } } else if (dice() < (J ? .5 : STOPS.has(v.n) ? .42 : .75) && !(J && v.a < 1000)) { const e = dice() < .55 && v.n !== 27 ? 1 : -1; waiting(v, e, 2, 0, dice() < .55 ? 26 + 20 * dice() : 0, J); if (dice() < .22 && v.n !== 27) waiting(v, -e, 2, 0, 0, J); } }
        { const g = SUNSET - A; if (K && g > 20 && g < 318 && wideOne.ride[0] !== turn) { wideOne.ride[0] = turn; for (const o of FOUR) for (const e of BOTH) waiting(wideOne, e, o, 0, 0, false); waiting(wideOne, 1, 6.5, 1, 0, false); } }
        nextCar -= dt; if (nextCar < 0) nextCar = oncoming(A, J ? 95 : 150, J ? 330 : 300, J) ? (J ? 26 : 19) + 9 * dice() : 1.5; nextLead -= dt; if (nextLead < 0) nextLead = K && leader(A) ? 55 + 40 * dice() : 6; nextBike -= dt; if (nextBike < 0) nextBike = cars[N - 1].on ? 8 : cyclist(A, J) ? 62 + 40 * dice() : 6;
      }
      let best = 130 * 130; spot.on = false; for (let i = 0; i < N; i++) { const c = cars[i], q = c.rule; if (c.on) drive(c, dt, A, D, V, J, lit); if (!c.on) { q.s = OFF; continue; } const m = c.a > 0 && c.d > 100 ? JUDAH : 0, side = c.d - m; if (abs(side) < 9.5 && (J === (m > 0))) { q.s = c.a + (J ? S1 : S0); q.side = side; const along = c.turning || abs(c.fd) > .5; q.long = along ? 2.6 : SIZE[c.kind].long + .15; q.wide = along && c.kind < 2 ? 2.2 : SIZE[c.kind].wide + (c.dir > 0 ? .12 : 0); } else q.s = OFF; if (c.kind < 2 && c.v > .6) { const e = (c.x - S.x) ** 2 + (c.z - S.z) ** 2; if (e < best) { best = e; spot.on = true; spot.x = c.x; spot.y = c.y + .6; spot.z = c.z; spot.v = c.v; } } }
    }};
}
