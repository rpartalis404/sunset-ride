// BY BUS FROM THE PARK UP TO THE TOWER, a small film between two rides. In the middle of the leap from Strawberry Hill the picture melts into the road by Blue Heron Lake: there the jump lands, and the bus waits.
//   roll    the ride still belongs to the player (rules/trail-ride.js, toStop): it comes down beside the bus and rolls out
//   arc     a soft bend around the nose of the bus into its light
//   board   the bike hangs on the rack; the rider walks around the corner to the door and gets in, the doors close, and the bus pulls out past the camera, the rider at the window
//   climb   it drives up the last road, the tower above it
//   off     beside the bus the ride goes on, in the player's hands. The camera comes around from the front
//   const trip = new BusTrip({bus, park, hill})       park, hill: the two courses of the bike (rules/climb.js)
//   trip.on      anything of this is going on             trip.film   the scene moves the rider and the camera, not the rules
//   trip.asked   the next part, when it is due: main.js melts the picture and calls trip.go(part, S, ride, body)
//   every picture: trip.update(dt, S, ride, body) before the body, trip.view(dt, camera, S, ride, body) after the camera          trip.skip()   on to the tower at once
import * as THREE from 'three/webgpu';
import {lerp, ss, clampTo, R} from '../shared/frame.js';
import {STOP, TOP} from '../rules/climb.js';
import {TOWER} from '../world/tower.js';
import {lampU, lampC} from '../rider/kit.js';
import {AXLE, NOSE, HALF, FLOOR, DOOR, SEAT} from './model.js';
const {sin, cos, atan2, asin, hypot, PI, min, max, abs, sqrt} = Math, wrap = a => atan2(sin(a), cos(a)), near = (x, to, half, dt) => to + (x - to) * 2 ** (-dt / half), soft = (a, b, t) => { const x = clampTo((t - a) / (b - a), 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
// everything below in the bus's own meters: u ahead of its rear axle, w to its right (the curb side), y above the road
const DOORS = (DOOR[0] + DOOR[1]) / 2, REST = [11.0, .02, 80],                                                              // where the bike comes to stand in front of the rack, and how far it has turned to the right
  ARC = {eye: [12.4, 1.42, -4.5], at: [10.55, .95, .1], fov: 54},                                                          // the camera at the end of the bend
  PATH = [[10.80, .55], [10.70, 1.25], [10.05, 1.92], [9.10, 1.98], [8.50, 1.66], [DOORS, 1.08], [DOORS - .05, .46], [8.02, .13], [7.2, .04], [6.3, .0]], WALK = 1.42, SILL = 1.29,      // the way from the rack into the bus
  BOARD = {eye: [13.9, 1.34, 2.75], at: [9.3, 1.16, .72], fov: 50}, GO = 4.55, PULL = 1.5,                                  // the camera at the curb; the bus starts after GO seconds
  HILL = {eye: [538, 3.75, 1.15], from: 530.5, side: .15, v: 9.2, long: 3.5};                                              // ride meters, meters right of the line, height; where the front axle begins
/** a smooth line through points, walked by its length: [x, y, angle] at a distance */
class Line {
  constructor(P, n = 12) { this.p = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); this.p.push([q(0), q(1)]); } } this.p.push(P.at(-1)); this.measure(); }
  measure() { this.at = [0]; for (let i = 1; i < this.p.length; i++) this.at.push(this.at[i - 1] + hypot(this.p[i][0] - this.p[i - 1][0], this.p[i][1] - this.p[i - 1][1])); this.long = this.at.at(-1); this.i = 0; return this; }
  get(d, out) { const A = this.at, P = this.p; d = clampTo(d, 0, this.long); let i = this.i; while (i > 0 && A[i] > d) i--; while (i < A.length - 2 && A[i + 1] < d) i++; this.i = i; const k = (d - A[i]) / max(1e-6, A[i + 1] - A[i]), dir = j => { const a = P[max(0, j - 1)], b = P[min(P.length - 1, j + 1)]; return atan2(b[1] - a[1], b[0] - a[0]); }, h = dir(i); out[0] = lerp(P[i][0], P[i + 1][0], k); out[1] = lerp(P[i][1], P[i + 1][1], k); out[2] = h + wrap(dir(i + 1) - h) * k; return out; }
}
const walkway = new Line(PATH);
export class BusTrip {
  constructor(o) { Object.assign(this, o, {on: false, film: false, phase: '', t: 0, asked: '', late: 0, away: false}); this.v = new THREE.Vector3(); this.M = new THREE.Matrix4(); this.N = new THREE.Matrix4(); this.K = new THREE.Matrix4(); this.q = [0, 0, 0]; this.p = {}; this.a = [0, 0, 0]; this.b = [0, 0, 0]; this.axle = {c: null, s: 0, d: 0, fx: 0, fz: 0, rx: 0, rz: 0, th: 0}; this.cam = {p: [0, 0, 0], yaw: 0, pitch: 0, fov: 50, v: [0, 0]}; this.eye = [0, 0, 0]; this.look = [0, 0, 0]; this.home = null; this.stage = new THREE.Matrix4(); this.ground = (x, z) => { const {c, s} = this.axle; return c.base(x, z, s) + c.rise(x, z, s); }; this.floor = (x, z) => this.step(x, z); this.body = null; }
  /* ---------- the bus on its road ---------- */
  /** it stands: the front axle s meters along a course, d beside its line */
  park_(c, s, d) { const A = this.axle, p = c.way.point(s, d, this.p); A.c = c; A.s = s; A.d = d; A.fx = p.x; A.fz = p.z; const q = c.way.point(s - AXLE, d, this.p); A.rx = q.x; A.rz = q.z; this.bus.steer = 0; this.bus.v = 0; this.set(); }
  /** it drives: the front wheels follow the line, the rear wheels follow them */
  drive(dt, v, d) {
    const A = this.axle, x = A.fx, z = A.fz, go = v * dt; A.s += go; A.d = d; const p = A.c.way.point(A.s, d, this.p); A.fx = p.x; A.fz = p.z; const dx = A.rx - p.x, dz = A.rz - p.z, l = hypot(dx, dz) || 1; A.rx = p.x + dx / l * AXLE; A.rz = p.z + dz / l * AXLE; this.bus.v = v; this.bus.gone += go;
    if (go > 1e-4) { const th = atan2(A.fx - A.rx, A.rz - A.fz), to = atan2(p.x - x, z - p.z); this.bus.steer = near(this.bus.steer, clampTo(wrap(to - th), -.7, .7), .10, dt); } this.set();
  }
  set() { const A = this.axle, g = (x, z, s) => A.c.base(x, z, s) + A.c.rise(x, z, s), a = this.a, b = this.b; a[0] = A.rx; a[1] = g(A.rx, A.rz, A.s - AXLE); a[2] = A.rz; b[0] = A.fx; b[1] = g(A.fx, A.fz, A.s); b[2] = A.fz; A.th = atan2(b[0] - a[0], a[2] - b[2]); this.bus.stand(a, b); }
  /** a place of the bus as it stood when this part began, in the world */
  spot(q, out) { this.v.set(q[0], q[1], q[2]).applyMatrix4(this.stage); out[0] = this.v.x; out[1] = this.v.y; out[2] = this.v.z; return out; }
  /** the ground for the feet: the road, and inside the door the floor of the bus. Under the body itself it is as high as the body is told to be */
  step(x, z) { const S = this.S; if (S && x === S.x && z === S.z) return S.y; const q = this.v.set(x, this.stage.elements[13], z).applyMatrix4(this.N), w = q.z, u = q.x; return w < SILL && u < NOSE - .2 ? this.sill : this.ground(x, z); }

  /* ---------- the parts ---------- */
  /** the leap has gone over into the lake road: the bus has just come and lets down its step */
  roll() { this.stop(); this.on = true; this.phase = 'roll'; this.t = 0; Object.assign(this.bus, {doors: 0, kneel: 0, brake: 1, blink: 1, guest: false, nod: 0, sway: 0}); this.bus.show(true); this.park_(this.park, STOP.nose - NOSE + AXLE, STOP.side); }
  /** the rules have brought the rider beside the bus */
  start(S, ride, cam) {
    this.film = true; this.phase = 'arc'; this.t = 0; this.asked = ''; this.stage.copy(this.bus.base); this.N.copy(this.stage).invert(); this.v.set(S.x, S.y, S.z).applyMatrix4(this.N); const u = this.v.x, w = this.v.z, a = wrap(S.th - this.axle.th), b = REST[2] * R, D = hypot(REST[0] - u, REST[1] - w) * 1.12, P = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, h0 = 2 * t ** 3 - 3 * t * t + 1, h1 = t ** 3 - 2 * t * t + t, h2 = 3 * t * t - 2 * t ** 3, h3 = t ** 3 - t * t; P.push([h0 * u + h1 * D * cos(a) + h2 * REST[0] + h3 * D * cos(b), h0 * w + h1 * D * sin(a) + h2 * REST[1] + h3 * D * sin(b)]); }
    this.bend = Object.assign(Object.create(Line.prototype), {p: P}).measure(); this.v0 = max(2.6, ride.v); this.T = 2 * this.bend.long / this.v0; this.up = max(0, S.y - this.ground(S.x, S.z)); this.keep(cam, S, ride);
  }
  /** where the camera is now and how fast it glides on */
  keep(cam, S, ride) { const m = cam.matrixWorld.elements, c = this.cam; cam.position.toArray(c.p); c.yaw = atan2(-m[8], m[10]); c.pitch = asin(clampTo(-m[9], -1, 1)); c.fov = cam.fov; c.v[0] = sin(S.th) * ride.v; c.v[1] = -cos(S.th) * ride.v; }
  /** the next part begins, behind a melting picture */
  go(part, S, ride, body) {
    this.asked = ''; this.phase = part; this.t = 0; this.late = 0; this.body = body; const {bus} = this;
    if (part === 'board') {
      this.film = true; Object.assign(bus, {doors: 1, kneel: 1, blink: 0, brake: 1}); this.sill = this.a[1] + FLOOR - .04; this.home ??= body.sand; body.sand = this.floor; body.shore.on = false; ride.still = false; ride.v = 0;
      ride.mode = 'log'; ride.log = {t: 8.8, walk: 11.4, seat: .4, back: 0, name: 'bus', place: {x: S.x, y: S.y, z: S.z, th: S.th}}; this.walks(0, 0, S, ride); body.reset(); body.group.visible = body.board.mesh.visible = body.rider.mesh.visible = true;
    } else if (part === 'climb') {
      this.film = true; this.leave(ride); body.rider.mesh.visible = false; bus.show(true); Object.assign(bus, {doors: 0, kneel: 0, blink: 0, brake: 0, guest: true}); this.park_(this.hill, HILL.from, HILL.side); this.stage.copy(bus.base); this.N.copy(this.stage).invert();
    } else {
      this.film = false; this.leave(ride); body.group.visible = body.rider.mesh.visible = body.board.mesh.visible = true; bus.show(true); Object.assign(bus, {doors: 1, kneel: 1, blink: 0, brake: .4, guest: false}); this.park_(this.hill, TOP.s - 2.4 - (NOSE - AXLE), 2.15); this.stage.copy(bus.base); this.N.copy(this.stage).invert();
    }
  }
  /** the rider is no longer on foot */
  leave(ride) { if (this.home && this.body) { this.body.sand = this.home; this.home = null; this.body.shore.on = false; } lampC.value.setRGB(0, 0, 0); ride.mode = 'roll'; ride.log = null; ride.still = false; this.S = null; }
  skip() { if (this.film && !this.asked) this.asked = 'off'; }
  /** all of it is over, or something else begins */
  stop(ride) { if (!this.on) return; if (this.film || this.home) { if (this.body) { this.leave(ride ?? {}); this.body.rider.mesh.visible = true; } } lampC.value.setRGB(0, 0, 0); this.on = this.film = false; this.phase = this.asked = ''; this.bus.show(false); }

  /* ---------- every picture: the bus and the rider ---------- */
  update(dt, S, ride) {
    if (!this.on) return; const {bus} = this, t = this.t += dt;
    if (this.phase === 'roll') { bus.doors = ss(.5, 1.4, t); bus.kneel = ss(.9, 1.9, t); bus.brake = lerp(1, .35, ss(.4, .8, t)); bus.blink = t < 1.2 ? 1 : 0; }
    else if (this.phase === 'arc') {
      const x = min(1, t / this.T), d = this.v0 * (t < this.T ? .5 * t + this.T / (2 * PI) * sin(PI * x) : this.T / 2), v = t < this.T ? this.v0 * .5 * (1 + cos(PI * x)) : 0, q = this.bend.get(d, this.q), h = this.axle.th + q[2], turn = dt > 1e-4 && v > .05 ? wrap(h - S.th) / dt : 0; bus.doors = near(bus.doors, 1, .15, dt); bus.kneel = near(bus.kneel, 1, .2, dt); bus.blink = 0;
      this.spot([q[0], 0, q[1]], this.eye); S.x = this.eye[0]; S.z = this.eye[2]; S.y = this.ground(S.x, S.z) + (this.up *= 2 ** (-dt / .08)); S.th = h; this.meters(S, ride, q[0], q[1]); ride.v = v; ride.turn = near(ride.turn, turn, .03, dt); ride.lean = 0; ride.air = false; ride.up = 0; if (t > this.T + .15) this.asked ||= 'board';
    } else if (this.phase === 'board') {
      this.walks(t, dt, S, ride); const on = this.gone; bus.doors = 1 - ss(GO - .9, GO, t); bus.kneel = 1 - ss(GO - .55, GO + .35, t); bus.blink = t > GO - .85 && t < GO + 1.85 ? -1 : 0; bus.brake = 1 - ss(GO - .2, GO, t); if (on > 5.14) this.body.rider.mesh.visible = false; bus.guest = t > GO + .35;
      if (t > GO) { const T = t - GO, v = min(PULL * T, 6.5); this.drive(dt, v, lerp(STOP.side, .55, ss(0, 15, this.axle.s - (STOP.nose - NOSE + AXLE)))); bus.nod = -.010 * ss(0, .5, T) * (1 - ss(2, 4, T)); bus.sway = .006 * sin(T * 2.2) * ss(0, 1, T); }
      this.spot([10, 0, 0], this.eye); if (t > GO + 3.35) this.asked ||= 'climb';
    } else if (this.phase === 'climb') { this.drive(dt, HILL.v, HILL.side); bus.sway = .006 * sin(t * 2.6); const A = this.axle; S.x = A.fx; S.z = A.fz; S.y = this.b[1]; S.th = A.th; S.s = A.s; S.d = A.d; ride.s = S.s; ride.d = S.d; ride.v = 0; if (t > HILL.long) this.asked ||= 'off'; }
    else if (this.phase === 'off') { bus.doors = 1 - ss(1.4, 2.3, t); bus.kneel = 1 - ss(2.0, 2.9, t); bus.brake = .35; if (ride.s > TOP.s + 48 && this.away || ride.s > TOP.s + 110) this.stop(ride); }
  }
  meters(S, ride, u, w) { S.s = STOP.nose - NOSE + u; S.d = STOP.side + w; ride.s = S.s; ride.d = S.d; ride.x = S.x; ride.z = S.z; ride.y = ride.y0 = S.y; ride.th = S.th; }
  /** on foot from the rack to the seat, a little slower over the high step */
  walks(t, dt, S, ride) {
    if (!t) this.gone = 0; const u = this.gone, d = this.gone = u + dt * WALK * min(1, t / .4) * (1 - .25 * ss(2.4, 3.1, u) * (1 - ss(4.3, 5.0, u))), q = walkway.get(d, this.q), w = q[1]; this.spot([q[0], 0, q[1]], this.eye); S.x = this.eye[0]; S.z = this.eye[2]; const th = atan2(this.stage.elements[0], -this.stage.elements[2]); S.th = th + q[2];
    // inside it is as high as the floor; the body rises softly while the first foot is on the step
    const out = this.ground(S.x, S.z); S.y = lerp(out, this.sill, ss(1.72, .98, w) * (q[0] < 9.0 ? 1 : 0)); if (q[0] < 8.35) S.y = this.sill; this.S = S; this.meters(S, ride, q[0], q[1]); ride.v = 0; ride.lean = 0; ride.turn = 0;
    // the light of the bus falls on whoever gets in
    this.spot([7.4, 2.15, 0], this.look); lampU.value.set(...this.look, 3.6); const k = ss(2.3, .9, w) * (q[0] < 9.4 ? 1 : 0); lampC.value.setRGB(1.25 * k, 1.02 * k, .74 * k);
  }

  /* ---------- every picture, after the ride's own camera: the eye ---------- */
  view(dt, cam, S, ride, body) {
    if (!this.on) return; const {bus, phase, t} = this; let see = true;
    if (phase === 'arc') {
      const c = this.cam, T = this.T + .5, k = soft(0, T, t), e = this.spot(ARC.eye, this.eye), g = clampTo(t / T, 0, 1), h0 = 2 * g ** 3 - 3 * g * g + 1, h1 = g ** 3 - 2 * g * g + g, h2 = 1 - h0, x = h0 * c.p[0] + h1 * T * c.v[0] * .9 + h2 * e[0], z = h0 * c.p[2] + h1 * T * c.v[1] * .9 + h2 * e[2], y = lerp(c.p[1], e[1], k), a = this.spot(ARC.at, this.look), m = ss(0, .5, k); a[0] = lerp(S.x, a[0], .5 * m); a[1] = lerp(S.y + .9, a[1], m); a[2] = lerp(S.z, a[2], .5 * m);
      const yaw = atan2(a[0] - x, z - a[2]), pitch = atan2(a[1] - y, hypot(a[0] - x, a[2] - z)), q = soft(0, T * .62, t); this.aim(cam, x, y, z, c.yaw + wrap(yaw - c.yaw) * q, lerp(c.pitch, pitch, q), lerp(c.fov, ARC.fov, k));
    } else if (phase === 'board') {
      // a friend at the curb: sees the rider in, then turns with the bus as it goes by
      const e = this.spot(BOARD.eye, this.eye), a = this.spot(BOARD.at, this.look), x = e[0], y = e[1], z = e[2], yaw0 = atan2(a[0] - x, z - a[2]), pitch0 = atan2(a[1] - y, hypot(a[0] - x, a[2] - z)); bus.place(SEAT.u + 1.4, 1.72, HALF, this.v); const yaw1 = atan2(this.v.x - x, z - this.v.z), pitch1 = atan2(this.v.y - y, hypot(this.v.x - x, this.v.z - z)), k = soft(GO + .2, GO + 2.9, t); let turn = wrap(yaw1 - yaw0); if (turn < -.4) turn += 2 * PI; turn = clampTo(turn, 0, 62 * R);
      this.aim(cam, x, y + .012 * sin(t * .9), z, yaw0 + turn * k + .008 * sin(t * .5), lerp(pitch0, clampTo(pitch1, 0, .12), k), lerp(BOARD.fov, 56, k));
    } else if (phase === 'climb') {
      const w = this.hill.way.point(HILL.eye[0], HILL.eye[1], this.p), x = w.x, z = w.z, y = this.hill.base(x, z, HILL.eye[0]) + HILL.eye[2], yaw1 = atan2(TOWER.x - x, z - TOWER.z), k = soft(.5, HILL.long + .4, t), yaw0 = w.th - .06; this.aim(cam, x, y, z, yaw0 + wrap(yaw1 - yaw0) * .75 * k, lerp(5, 24, k) * R, lerp(60, 66, k));
    } else if (phase === 'off') {
      // from in front of the rider around to behind, into the ride's own camera
      const T = 2.9, k = soft(.35, T, t); if (k < 1) { const m = cam.matrixWorld.elements, x1 = cam.position.x - S.x, z1 = cam.position.z - S.z, y1 = cam.position.y, r1 = hypot(x1, z1), a1 = wrap(atan2(x1, -z1) - S.th), a0 = -30 * R, a = a0 + (a1 > 0 ? a1 - 2 * PI - a0 : a1 - a0) * k, r = lerp(5.0, r1, k), x = S.x + sin(S.th + a) * r, z = S.z - cos(S.th + a) * r, y = max(lerp(S.y + 1.15, y1, k), this.ground(x, z) + .5), yaw1 = atan2(-m[8], m[10]), pitch1 = asin(clampTo(-m[9], -1, 1)), yaw0 = atan2(S.x - x, z - S.z), pitch0 = atan2(S.y + 1.15 - y, r), q = ss(.55, 1, k); this.aim(cam, x, y, z, yaw0 + wrap(yaw1 - yaw0) * q, lerp(pitch0, pitch1, q), lerp(50, cam.fov, k)); }
      this.v.set(this.axle.rx, 0, this.axle.rz); const m = cam.matrixWorld.elements; see = (this.v.x - cam.position.x) * -m[8] + (this.v.z - cam.position.z) * -m[10] > -6; }
    this.away = !see; bus.update(dt, cam, this.ground); if (this.film && phase !== 'arc') this.hang(body);
  }
  aim(cam, x, y, z, yaw, pitch, fov) { cam.position.set(x, y, z); cam.fov = fov; cam.up.set(0, 1, 0); cam.lookAt(x + sin(yaw) * cos(pitch), y + sin(pitch), z - cos(yaw) * cos(pitch)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  /** the bike rides on the rack */
  hang(body) { const b = body.board; b.steer = 0; b.whip = 0; b.squash = 0; b.crank = 0; b.place(this.M.copy(body.group.matrix).invert().multiply(this.bus.rack(this.K)), 0); body.dress(); }
}
