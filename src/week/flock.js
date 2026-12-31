// WHO FLIES ALONG. Flow is a quiet number that nobody ever sees; but when everything goes well two ravens on the street and a hawk in the park come from behind, fly beside the rider a few meters up for a quarter of a minute (at sea it is the pelicans: sealife.js). Then they drop away and do not come again for a good while: nobody has two ravens in front of him all the way to the ocean.
//   const wings = makeFlock(world)      folk.wings = wings      wings.update(dt, w)  every picture, called by folk.update: w is what the world hears (game/told.js)      wings.reset()  a ride begins
//   wings.on: 0 nobody, 1 they come and stay, 2 they drop away      wings.look {x, y, z}: the nearest of them
import {flyBody, poseFlyer} from '../park/birds.js';
import {skin, free, send} from '../park/beasts.js';
import {clampTo, ss} from '../shared/frame.js';
const {sin, cos, atan2, hypot, exp, min, max, round, PI} = Math, COME = .75, STAY = .6, LONG = 15, PAUSE = 110, wrap = a => a - 2 * PI * round(a / (2 * PI));
// each one: its row in the table of beasts.js (58 to 67 are the animals of the sea), meters ahead of the rider, meters to his right, meters over the ground, size, how much it likes to glide
const TEAM = {street: ['raven', [[68, 4.8, -2.6, 2.9, 1.08, .55], [69, 7.6, 3.0, 3.9, 1.0, .50]]], park: ['hawk', [[70, 6.4, -.9, 3.1, 1.18, .85]]]};
export function makeFlock(world) {
  const me = {on: 0, look: {x: 0, y: 0, z: 0}}, teams = {}, pt = {}, one = {}, call = {x: 0, y: 0, z: 0, on: false, kind: 'raven', v: 0, ring: 0, loud: .7}; world.spots?.set('ravens that fly along', call); let was = '', gone = 0, pace = 9, here = 0, rest = 0;
  for (const place in TEAM) { const [kind, rows] = TEAM[place], F = flyBody(kind); teams[place] = {F, mesh: skin(F, [], {name: `a ${kind} that flies along`}), rows: rows.map(r => r[0]), birds: rows.map(([row, ahead, side, up, size, glide], k) => { free(row, 1); return {row, k, ahead, side, up, size, likes: glide, o: k * 2.3, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, th: 0, bank: 0, tilt: 0, beat: k * .4, amp: .8, t: 0}; })}; }
  const none = [], hide = () => { me.on = 0; call.on = false; for (const p in teams) teams[p].mesh.wear(none); };
  me.reset = () => { hide(); rest = 0; };
  me.update = (dt, w) => {
    const place = w.place || 'street', T = teams[place]; if (place !== was) { if (me.on) hide(); was = place; } if (!T || dt <= 0 || !w.S) return;
    const {ride, S} = w, v = ride?.v ?? 0, felt = ride?.flow?.felt ?? 0, c = place === 'park' ? world.park : world.skate, dir = w.way === -1 ? -1 : 1, rides = !!ride && v > 4 && ride.mode !== 'log' && ride.mode !== 'bus' && !ride.ended; if (!c) return;
    rest -= dt; if (!me.on) {
      if (rest > 0 || felt < COME || !rides) return; me.on = 1; gone = here = 0; rest = PAUSE; const th = S.th, fx = sin(th), fz = -cos(th); if (place === 'street') { call.ring++; call.on = true; }
      for (const b of T.birds) { const out = (b.side < 0 ? -1 : 1) * 6.5, back = 13 + 5 * b.k; b.x = S.x - fx * back - fz * out; b.z = S.z - fz * back + fx * out; b.y = S.y + 7.5 + b.k; b.vx = fx * v; b.vz = fz * v; b.vy = 0; b.th = th; b.bank = b.tilt = b.t = 0; b.amp = .8; }
    } else if (me.on === 1 && ((here += dt) > LONG || felt < STAY || !rides)) { me.on = 2; gone = 0; pace = max(7.5, v * .74); call.on = false; }
    if (me.on === 2 && (gone += dt) > 15) { hide(); return; }
    let best = 1e9; for (const b of T.birds) {
      const t = b.t += dt; let wx, wy, wz, rate = 15;
      if (me.on === 1) {
        // a place in the air before him that wanders a little; it follows the bends of the way, stays between the houses or the trees, and over his head when he jumps
        const n = c.way.n ?? 1e9, s = clampTo(S.s + dir * (b.ahead + 1.6 * sin(t * .47 + b.o) + .10 * max(0, v - 10)), 2, n - 3), lim = place === 'park' ? 1.5 : max(2, min(6, (c.half?.[round(s)] ?? 6) + 1)); c.way.point(s, clampTo((S.d ?? 0) + dir * (b.side + 1.1 * sin(t * .41 + b.o * 2)), -lim, lim), pt);
        const y = max(c.base(pt.x, pt.z, s) + (c.rise ? c.rise(pt.x, pt.z, s) : 0) + b.up + .45 * sin(t * .73 + b.o), S.y + 2.5), dx = pt.x - b.x, dz = pt.z - b.z, l = min(1.15, 8.5 / max(.1, hypot(dx, dz))); wx = sin(pt.th) * dir * v + dx * l; wz = -cos(pt.th) * dir * v + dz * l; wy = clampTo((y - b.y) * 1.3, -3.6, 3.6);
      } else { const e = b.th + (b.side < 0 ? -1 : 1) * .30 * ss(9, 1, gone); wx = sin(e) * pace; wz = -cos(e) * pace; wy = 2.1 * ss(0, 1.6, gone); rate = 4.5; }
      const ax = wx - b.vx, ay = wy - b.vy, az = wz - b.vz, f = min(1, rate * dt / max(1e-4, hypot(ax, ay, az))); b.vx += ax * f; b.vy += ay * f; b.vz += az * f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const speed = hypot(b.vx, b.vz), turn = wrap(atan2(b.vx, -b.vz) - b.th), k = 1 - exp(-dt * 5); if (speed > .5) b.th += turn * min(1, dt * 6); b.bank += (clampTo(turn * 3.4, -.8, .8) - b.bank) * k; b.tilt += (clampTo(b.vy / max(speed, 4) * .7, -.4, .45) - b.tilt) * k;
      const rest = ss(.75 - 1.5 * b.likes, 1.1 - 1.5 * b.likes, sin(t * .83 + b.o * 1.7)) * ss(1.6, 2.8, t), work = max(1 - rest, clampTo(b.vy * .45, 0, 1), me.on === 2 ? ss(3, 1, gone) : 0); b.amp += (.08 + .82 * work - b.amp) * (1 - exp(-dt * 4)); b.beat += dt * (place === 'park' ? 1.7 + 1.4 * work : 2.1 + 1.9 * work);
      one.x = b.x; one.y = b.y; one.z = b.z; one.th = b.th; one.bank = b.bank; one.tilt = b.tilt; one.beat = b.beat; one.amp = b.amp; one.glide = place === 'park' ? .16 : .10; one.size = b.size * (me.on === 2 ? max(.02, 1 - ss(10, 15, gone)) : 1); poseFlyer(b.row, T.F, one);
      const d = (b.x - S.x) ** 2 + (b.z - S.z) ** 2; if (d < best) { best = d; me.look.x = b.x; me.look.y = b.y; me.look.z = b.z; }
    }
    call.x = me.look.x; call.y = me.look.y; call.z = me.look.z; T.mesh.wear(T.rows); send();
  };
  return me;
}
