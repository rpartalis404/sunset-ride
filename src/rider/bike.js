// THE MOUNTAIN BIKE: a trail hardtail. Wheels of radius .37 m, 1.15 m apart, a fork with 12 cm of travel, disc brakes, one chainring, a saddle that sinks out of the way, a wide bar on a short stem.
// Space: z 0 is the middle between the wheels, y 0 the ground. Set the numbers (spin crank steer whip squash drop) and call place(matrix, tilt).
import * as THREE from 'three/webgpu';
import {Ride, look, rod, loft, turn, mm, pipe, METAL, DARK, V, M, RAD, clamp, v3, qof, mm4, mt, mx, my, add} from './kit.js';
const {sin, cos, abs, min, max, PI, sqrt} = Math, TAU = PI * 2, len = (a, b) => sqrt(a * a + b * b);
export const WHEEL = .37, REAR = -.575, FRONT = .575, BB = V(0, .318, -.143), CRANK = .170, TRAVEL = .12;
// the steering axis leans back by 24.5 degrees and passes a little behind the front axle; along() is a point on it, so many meters above the axle
const TILT = 24.5 * RAD, UPWARD = V(0, cos(TILT), -sin(TILT)), AHEAD = V(0, sin(TILT), cos(TILT)), FOOT = V(0, WHEEL, FRONT).addScaledVector(AHEAD, -.044), along = (h, x = 0, f = 0) => { const p = FOOT.clone().addScaledVector(UPWARD, h).addScaledVector(AHEAD, f); p.x += x; return p; };
const SEAT = V(0, cos(16 * RAD), -sin(16 * RAD)), post = h => BB.clone().addScaledVector(SEAT, h);                       // a point on the seat tube
export const SADDLE = .715;                                                                                              // from the middle of the cranks to the top of the saddle when it is up
const GRIP = V(.334, 0, 0).add(along(.676, 0, .012)).add(V(0, .036, 0));
export class Bike extends Ride {
  spin = 0; crank = 0; steer = 0; whip = 0; squash = 0; drop = 0; frame = M(); bar = M(); ped = [M(), M()]; bikeSpace = M();
  constructor() {
    super(); const side = [1, -1], p = v => [v.x, v.y, v.z];
    const bone = look(0xcfc3a8, {rough: .34, fuzz: .10}), stripe = look(0xcfc3a8, {rough: .34, fuzz: .10, two: 0xc9543a, paint: (x, y, z, u) => .010 - min(abs(u - .30), abs(u - .345)) * .6}), dark = look(0x24262b, {rough: .5, fuzz: .06}), black = look(0x17181b, {rough: .3, metal: .3}), steel = look(0x9aa0a6, {rough: .32, metal: 1}), chain = look(0x6b6f74, {rough: .4, metal: 1}), rubber = look(0x1c1d20, {rough: .95});
    const f = (shape, l, nv = 14) => this.add('frame', shape, nv, l);
    // frame: a strongly sloping top tube, a fat down tube, slim stays
    f(rod(along(.522), along(.634), .0265, .0235), bone, 18); f(pipe([[...p(along(.612)), .0185], [0, .800, .060, .0168], [...p(post(.345)), .0155]], 14), bone, 16); f(pipe([[...p(along(.545)), .0235], [0, .600, .092, .0245], [...p(BB), .0225]], 18), stripe, 18); f(rod(post(0), post(.402), .0175, .0172), bone, 16); f(rod(post(.392), post(.412), .0205), dark, 16); f(rod(V(-.0385, BB.y, BB.z), V(.0385, BB.y, BB.z), .0245), dark, 18);
    for (const s of side) {
      f(pipe([[s * .010, ...p(post(.352)).slice(1), .0078], [s * .040, .585, -.330, .0082], [s * .060, .470, -.470, .0078], [s * .066, .384, REAR + .004, .0072]], 16), bone, 10); f(pipe([[s * .026, BB.y + .004, BB.z - .010, .0125], [s * .040, .322, -.250, .0120], [s * .058, .345, -.430, .0095], [s * .066, .366, REAR + .010, .0078]], 16), bone, 10);
      f(rod(V(s * .058, WHEEL, REAR), V(s * .073, WHEEL, REAR), .0165, .0130), dark, 12);
    }
    f(rod(V(.058, .452, -.508), V(.058, .432, -.545), .017, .014), dark, 8);                                              // rear caliper
    // chain: over the ring, over a middle sprocket, down through the two wheels of the derailleur and back
    { const x = -.0475, arc = (cy, cz, r, a, b, n) => Array.from({length: n}, (_, i) => { const t = a + (b - a) * i / (n - 1); return [x, cy + sin(t) * r, cz + cos(t) * r, .0048]; }); f(pipe([...arc(BB.y, BB.z, .0625, -1.75, 1.75, 9), ...arc(WHEEL, REAR, .046, 1.45, 3.75, 6), [x, .292, -.592, .0048], [x, .262, -.566, .0048], [x, .226, -.574, .0048], [x, .207, -.548, .0048], [x, .216, -.500, .0048]], 90, true), chain, 6); f(pipe([[-.060, .350, -.588, .010], [-.064, .300, -.592, .012], [-.058, .272, -.574, .010], [-.056, .205, -.552, .008]], 12), dark, 8); for (const [y, z] of [[.272, -.574], [.214, -.553]]) f(turn(V(x - .006, y, z), V(1), mm('0 2|0 17|12 17|12 2')), dark, 14); }
    // saddle on its telescopic post
    { const g = post(SADDLE), s = (shape, l, nv = 14) => this.add('saddle', shape, nv, l); s(rod(post(.375), post(SADDLE - .052), .0154), black, 14); s(rod(post(SADDLE - .064), post(SADDLE - .034), .021, .019), dark, 12); for (const q of side) s(pipe([[q * .010, g.y - .046, g.z + .105, .0036], [q * .021, g.y - .052, g.z + .02, .0036], [q * .021, g.y - .050, g.z - .06, .0036], [q * .034, g.y - .028, g.z - .11, .0036]], 10), steel, 6);
      s([26, (i, th) => { const u = i / 25, z = .150 - .275 * u, w = i && i < 25 ? .0195 + .054 * clamp((u - .40) / .44) ** 1.7 * (1 - .30 * clamp((u - .86) / .14) ** 2) : 1e-4, c = cos(th), q = sin(th), top = .010 * clamp((u - .72) / .28) ** 2 - .008 * clamp((.14 - u) / .14) ** 2, h = q > 0 ? .012 : .024 - .008 * u; return [Math.sign(c) * abs(c) ** .8 * w, g.y - .012 + top + q * h - .010 * (c * c) * clamp((u - .4) / .4), g.z + z]; }], look(0x26272b, {rough: .7, fuzz: .15, two: 0xcfc3a8, paint: (x, y, z, u, v) => .0016 - abs(abs(x) - .0095)}), 22); }
    // wheels: knobs in rows, tan walls, a light rim, crossed spokes, brake discs; the sprockets turn with the rear one
    const N = 168, tire = look(0x1f2023, {rough: .96, two: 0xc79c68, paint: (x, y, z) => .0125 - abs(len(y, z) - .3345)}), T = mm('-15 312|-21 317|-26.5 326|-29.5 338|-30 349|-27 357.5|-19 363|-9.5 366|0 367|9.5 366|19 363|27 357.5|30 349|29.5 338|26.5 326|21 317|15 312|0 309');
    const hoop = (w, rows, nv, l, lift) => this.add(w, [rows.length, (i, th) => { const r = rows[i][1] + (lift ? lift(i, Math.round(th / TAU * nv) % nv) : 0); return [-rows[i][0], r * cos(th), r * sin(th)]; }], nv, l, true);
    for (const w of ['wheel0', 'wheel1']) {
      hoop(w, T, N, tire, (i, j) => { if (i < 5 || i > 11) return 0; const k = (j + (i % 2) * 2) % 4; return k < 2 ? (i === 5 || i === 11 ? .0074 : .0062) : -.0012; });
      hoop(w, mm('-15 311|-15.5 296|-9 286|9 286|15.5 296|15 311|10 305|-10 305'), 72, dark); const R = w === 'wheel0' ? .080 : .090, x = w === 'wheel0' ? .055 : .052;
      this.add(w, turn(V(-.050), V(1), mm(w === 'wheel0' ? '0 11|0 16|10 27|16 27|22 19|76 19|82 25|90 25|96 15|100 13|100 9' : '0 11|0 14|14 23|19 23|25 15|74 15|80 23|86 23|96 14|100 12|100 9')), 16, dark);
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, s = i % 2 ? .030 : -.034, b = a + (i % 4 < 2 ? .95 : -.95); this.add(w, rod(V(s, cos(b) * .024, sin(b) * .024), V(s * .10, cos(a) * .288, sin(a) * .288), .0013), 3, look(0x55585e, {rough: .35, metal: .8})); }
      hoop(w, [[-x - .001, R], [-x + .001, R], [-x + .001, R - .019], [-x - .001, R - .019]], 48, steel); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.add(w, rod(V(x, cos(a) * .018, sin(a) * .018), V(x, cos(a + .5) * (R - .016), sin(a + .5) * (R - .016)), .0032), 4, dark); }
    }
    this.add('wheel0', turn(V(-.060), V(1), mm('0 14|0 24|3 24|3 30|7 30|7 37|11 37|11 46|15 46|15 57|19 57|19 70|23 70|23 84|26 84|26 20')), 30, chain);
    // cranks and pedals
    this.add('crank', turn(V(-.0500), V(1), mm('0 44|0 63.5|4 63.5|4 44|0 44')), 44, dark); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; this.add('crank', rod(V(-.046, 0, 0), V(-.047, sin(a) * .050, cos(a) * .050), .010, .006), 6, dark); }
    for (const s of side) { this.add('crank', [12, (i, th) => { const u = clamp((i - 1) / 9), end = !i || i === 11, w = end ? 1e-4 : .0175 - .006 * u + .004 * clamp((u - .9) * 10), h = end ? 1e-4 : .0085 - .002 * u; return [s * (.058 + .012 * u) + cos(th) * h * s, sin(th) * w, -s * (u * CRANK * 1.05 - .010)]; }], 12, black); this.add('crank', rod(V(s * .066, 0, -s * CRANK), V(s * .176, 0, -s * CRANK), .0062), 8, steel); this.add('crank', rod(V(0, 0, 0), V(s * .062, 0, 0), .0140), 12, dark); }
    side.forEach((s, i) => { for (const z of [-.043, -.016, .016, .043]) this.add('pedal' + i, loft([[z - .0060, .050, -.0072, .0072, .35], [z + .0060, .050, -.0072, .0072, .35]]), 12, dark); for (const x of [-.045, .045]) this.add('pedal' + i, rod(V(x, 0, -.048), V(x, 0, .048), .0076), 8, dark); });
    // bars: stem, one long bar with a little rise and sweep, grips, levers, hoses; the upper half of the fork turns with them
    const b = (shape, l, nv = 12) => this.add('bars', shape, nv, l), C = along(.676, 0, .040); b(rod(along(.636), along(.694), .0205, .0195), dark, 16); b(rod(along(.676, 0, .004), C, .0205, .0205), dark, 14); b(rod(V(-.026, C.y, C.z), V(.026, C.y, C.z), .0225), dark, 14);
    const Y = GRIP.y, Z = GRIP.z; b(pipe([[-.398, Y + .006, Z - .008, .0112], [-.200, Y - .012, Z + .018, .0112], [-.120, C.y + .004, C.z, .0140], [0, C.y, C.z, .0172], [.120, C.y + .004, C.z, .0140], [.200, Y - .012, Z + .018, .0112], [.398, Y + .006, Z - .008, .0112]], 34), black, 10);
    for (const s of side) { b(pipe([[s * .262, Y - .0065, Z + .0085, .0160], [s * .334, Y, Z, .0158], [s * .388, Y + .006, Z - .0080, .0166], [s * .392, Y + .006, Z - .0085, .0195], [s * .403, Y + .007, Z - .0098, .0195]], 8), rubber, 14); b(rod(V(s * .236, Y - .012, Z + .014), V(s * .214, Y - .014, Z + .044), .010, .008), dark, 8); b(pipe([[s * .226, Y - .013, Z + .046, .0058], [s * .262, Y - .010, Z + .058, .0050], [s * .316, Y - .006, Z + .050, .0052]], 9), steel, 7); }
    b(pipe([[.214, Y - .016, Z + .050, .0032], [.120, Y - .010, Z + .122, .0032], [.040, Y - .110, Z + .120, .0032], [.066, .690, .455, .0032], [.074, .560, .482, .0032]], 24), rubber, 6); b(pipe([[-.214, Y - .016, Z + .050, .0032], [-.110, Y + .000, Z + .130, .0032], [-.024, Y - .090, Z + .105, .0032], [-.020, .865, .345, .0032]], 20), rubber, 6);
    b(loft([[-.030, .030, -.020, .012, .6], [.030, .030, -.020, .012, .6]].map(r => r)).map((q, i) => i ? (a, th) => { const v = q(a, th), w = along(.500 + v[1], v[0], v[2]); return [w.x, w.y, w.z]; } : q), dark, 14);
    b(pipe([[...p(along(.478, .070)), .0215], [...p(along(.506, .050)), .0215], [...p(along(.512, 0)), .0225], [...p(along(.506, -.050)), .0215], [...p(along(.478, -.070)), .0215]], 14), dark, 12); for (const s of side) b(rod(along(.250, s * .068), along(.500, s * .068), .0172), look(0x3a3530, {rough: .18, metal: .9}), 14);
    // the lower half slides up and down with the wheel
    const l = (shape, k, nv = 14) => this.add('lowers', shape, nv, k); for (const s of side) { l(rod(along(-.010, s * .068, .010), along(.352, s * .068), .0205, .0240), dark, 16); l(rod(V(s * .050, WHEEL, FRONT), V(s * .078, WHEEL, FRONT), .0175, .0150), dark, 12); l(rod(along(.342, s * .068), along(.360, s * .068), .0255), black, 16); }
    l(pipe([[...p(along(.330, .068, .006)), .013], [...p(along(.404, .046, .016)), .012], [...p(along(.424, 0, .018)), .012], [...p(along(.404, -.046, .016)), .012], [...p(along(.330, -.068, .006)), .013]], 18), dark, 10); l(rod(along(.095, .062, -.044), along(.142, .062, -.040), .015, .014), dark, 8);
    this.done(); this.top = SADDLE;
  }
  /** m: where the bike is, tilt: how much further it leans than its rider */
  place(m, tilt = 0) {
    const K = this.kit, c = clamp(this.squash, 0, TRAVEL), o = this.bikeSpace.copy(this.lean(m, .03, tilt)), dive = Math.atan2(c * UPWARD.y, FRONT - REAR), nose = mm4(mm4(mm4(o, mt(0, WHEEL, REAR)), mx(dive)), mt(0, -WHEEL, -REAR));
    const f = this.frame.copy(this.whip ? about(nose, this.whip) : nose), b = this.bar.copy(about(nose, this.steer)); K.place('frame', f); K.place('saddle', mm4(f, mt(0, -SEAT.y * this.drop, -SEAT.z * this.drop))); K.place('bars', b); const low = mm4(b, mt(0, UPWARD.y * c, UPWARD.z * c)); K.place('lowers', low);
    K.place('wheel0', mm4(mm4(f, mt(0, WHEEL, REAR)), mx(this.spin))); K.place('wheel1', mm4(mm4(low, mt(0, WHEEL, FRONT)), mx(this.spin))); K.place('crank', mm4(mm4(f, mt(0, BB.y, BB.z)), mx(this.crank)));
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.ped[i].copy(mm4(f, mt(s * .130, BB.y + sin(this.crank) * s * CRANK, BB.z - cos(this.crank) * s * CRANK))); K.place(PEDAL[i], this.ped[i]); }
  }
  contact(i, f, pos, q) { pos.set(f[0], .0145 + f[1], f[2]).applyMatrix4(this.ped[i]); q.setFromRotationMatrix(this.ped[i]); }
  /** roll: so far (radians) both hands have rolled around their grips, for arms that cross */
  roll = 0;
  grip(i, wrist, dir, palm) { const s = i ? -1 : 1, q = qof(this.bar), c = cos(this.roll), n = sin(this.roll); dir.set(-s * .16, -.44 * c - .88 * n, -.44 * n + .88 * c).normalize().applyQuaternion(q); palm.set(0, -.89 * c + .45 * n, -.89 * n - .45 * c).applyQuaternion(q); wrist.copy(add(add(v3(s * GRIP.x, GRIP.y, GRIP.z).applyMatrix4(this.bar), palm, -.036), dir, -.082)); }
}
const PEDAL = ['pedal0', 'pedal1'], AXIS = UPWARD.clone(), turnQ = new THREE.Quaternion(), turnM = M();
/** m, turned about the steering axis by so many degrees */
const about = (m, a) => mm4(mm4(mm4(m, mt(FOOT.x, FOOT.y, FOOT.z)), turnM.makeRotationFromQuaternion(turnQ.setFromAxisAngle(AXIS, a * RAD))), mt(-FOOT.x, -FOOT.y, -FOOT.z));
export {GRIP, UPWARD, along};
