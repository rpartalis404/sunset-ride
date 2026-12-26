// THE END OF EVERY RIDE. The rider steps off, walks the last steps to a log and sits down. The sun has been waiting a finger above the sea; now it comes down until it touches the water, and there it stays: in this game it is always sunset, never night.
// Then a look back: the city and the tower in the last light. Meanwhile there is the break (break.js), and after it the picture melts into the next ride (main.js: nextRide).
// The view belongs to the player all the time (gaze.js); what is called the story's shot in here is where the camera goes when nobody touches the mouse: behind the rider, closer when his hands are busy, and once around him for the look back.
//   const end = new Ending(atTheLog(LOG, ground))     end.start(S, ride, cam, where)     each frame: end.update(dt, S, ride, cam) -> sets S, the camera and end.hour     end.seated, end.turned (the look back is over), end.done
//   end.far: how far the row of friends reaches to the rider's right, end.band: the four play on the dune (main.js sets both), end.treat: his hands are busy
//   where = {name, ground(x, z), seat: height, to: [x, z] of the seat, th: where the eyes go, corner: [x, z] the way leads around, back(cam space): the look back}: the log on the beach, or the fallen tree under the tower
import {lerp, ss, clampTo, W, R, D3} from '../shared/frame.js';
import {Gaze} from './gaze.js';
const {sin, cos, tan, atan, atan2, hypot, PI} = Math, wrap = a => atan2(sin(a), cos(a)), bell = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t)), soft = (a, b, t) => { const x = clampTo((t - a) / (b - a), 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const BENDS = 48, PACE = 1.2, EASE = [.8, 1.0];                                  // the walk: meters a second, and the seconds it takes to get into it and to stop
export const SUN = {start: 5.2, wait: 2.9, rest: 1.8, off: .9, sit: 1.1, settle: 2.2, down: 25, after: 5, turn: 7, stay: 28};   // start, wait, rest: the height of the sun's upper edge in degrees when a ride begins, when it ends, and at last on the log; it is 2.5 high, so at rest a little more than a quarter of it is in the sea
/** the log at Judah Street. d: where along it the rider sits (meters north of Kirkham); the way there leads around its south end */
export const atTheLog = (LOG, ground, d = 194.0) => { const [x, , z] = W(LOG.a + .47, d, 0), [cx, , cz] = W(LOG.a + 2.5, LOG.d0 - 2.0, 0); return {name: 'log', ground, seat: LOG.seat, to: [x, z], corner: [cx, cz], th: atan2(D3[0], -D3[1]) + 3.5 * R,   // seaward: west along Judah
  // the look back, from the water's side through a long lens: the rider, and over the crest of the dune the tower
  eye: [-9.2, 0, .95], at: [3434.9, 416.7], beside: -2.4, pitch: 1.1, fov: 19, over: 0, high: .52}; };
/** the fallen blue gum on the western rim of the tower's hill. The look back: from a little below on the slope, up along the tower */
export const underTheTower = (yard, TOWER) => { const g = yard.gum, f = [sin(g.th), -cos(g.th)], r = [cos(g.th), sin(g.th)], o = (a, b) => [g.x + f[0] * a + r[0] * b, g.z + f[1] * a + r[1] * b]; return {name: 'tower', ground: yard.ground, seat: g.seat, to: o(.47, 0), corner: o(2.5, g.long[0] + 3.0), th: g.th, eye: [-8.6, -1.6, -.9], at: [TOWER.x, TOWER.z], beside: 0, pitch: 25, fov: 62, near: [2.0, 1.75, .70], over: .55, high: 1.05, low: 1.3}; };   /* low: over the tall grass */
/** the concert in Kezar Stadium: a bench at the edge of the red track, the crowd on the grass, the stage behind it, and above the stage, on its hill, the tower. The evening sun comes from the right; it stays where it is, for the ride goes on. The look back: from ahead of the rider toward the sunset */
export const atTheConcert = (ground, R0 = R) => ({name: 'concert', ground, seat: .44, to: [3168.5, -923.4], corner: [3171.5, -921.0], th: 179 * R0, eye: [-5.6, -2.3, .72], at: [2300, -985], beside: 6, pitch: 2.5, fov: 40, near: [1.5, -1.9, .66], over: .2, high: .52, low: .5, wait: 3.1, rest: 2.96});
export class Ending {
  constructor(where) { this.at = where; this.on = false; this.t = 0; this.hour = SUN.wait; this.gaze = new Gaze(); }
  get ground() { return this.at.ground; }
  start(S, ride, cam, where = this.at) {
    this.at = where; const [x1, z1] = where.to, ahead = (S.x - x1) * sin(where.th) - (S.z - z1) * cos(where.th) > .6, [xc, zc] = ahead ? [(S.x + x1) / 2, (S.z + z1) / 2] : where.corner, off = ride.part === 'walk' ? 0 : ride.kind === 'bike' ? 1.2 : .62;
    Object.assign(this, {on: true, t: 0, late: null, off, from: {x: S.x, z: S.z, th: S.th}, corner: {x: xc, z: zc}, to: {x: x1, z: z1, th: where.th}, walk: this.pace(S, xc, zc, x1, z1, ride.part === 'walk' ? ride.v : 0), hour0: null, done: false, low: false, back: false, settled: false, until: 0, quiet: false, seated: false, turned: false, treat: false, heard: 0, asked: false, turnAt: 0, led: 0, skip: 0, by: {u: 0, hold: 0, front: false, side: 1}, cam0: {p: cam.position.toArray(), yaw: 0, pitch: 0, fov: cam.fov}});
    const m = cam.matrixWorld.elements; this.cam0.yaw = atan2(-m[8], m[10]); this.cam0.pitch = Math.asin(clampTo(-m[9], -1, 1)); ride.mode = 'log'; ride.log = {t: 0, off, seat: where.seat, back: 0, walk: this.walk, name: where.name, gaze: this.gaze.body, place: {x: x1, y: where.ground(x1, z1) + where.seat, z: z1, th: where.th}};   // place: the top of the wood where the rider will sit, and where the eyes will go
    this.gaze.begin(where.th, where.high);
  }
  /** the way to the seat in meters, and the seconds for it: from the speed v0 of the ride into one even pace, and a soft end */
  pace(S, xc, zc, x1, z1, v0) {
    const L = this.run ??= new Float64Array(BENDS + 1); let x = S.x, z = S.z; for (let i = 1; i <= BENDS; i++) { const e = i / BENDS, f = 1 - e, X = f * f * S.x + 2 * e * f * xc + e * e * x1, Z = f * f * S.z + 2 * e * f * zc + e * e * z1; L[i] = L[i - 1] + hypot(X - x, Z - z); x = X; z = Z; }
    const [a, b] = EASE, all = L[BENDS], v = this.v = Math.min(PACE, all / (.6 * (a + b))); this.v0 = v0; return Math.max(a + b, (all - a * v0 / 2 + (a + b) * v / 2) / v);
  }
  /** t seconds after the first step: how far along the bend, 0 to 1 */
  along(t) { const L = this.run, [a, b] = EASE, {v, v0} = this, u = Math.min(1, t / a), r = Math.max(0, 1 - (this.walk - t) / b), s = Math.min(L[BENDS], v0 * Math.min(t, a) + (v - v0) * a * u * u * u * (1 - u / 2) + v * Math.max(0, t - a) - v * b * r * r * r * (1 - r / 2)); let i = 0; while (i < BENDS - 1 && L[i + 1] < s) i++; return clampTo((i + (s - L[i]) / (L[i + 1] - L[i] || 1)) / BENDS, 0, 1); }
  /** the band on the dune begins: a look over the shoulder */
  hears() { this.heard ||= this.t; }
  /** somebody still looks at something: stay at least this many seconds more */
  linger(seconds) { this.until = Math.max(this.until, this.t + seconds); }
  stop(ride) { this.on = false; ride.mode = 'roll'; ride.log = null; }
  update(dt, S, ride, cam, hourNow) {
    this.t += dt; this.late ??= dt; const t = this.t, {from, to} = this, W0 = this.off, W1 = W0 + this.walk, W2 = W1 + SUN.sit, W3 = W2 + SUN.settle, sunset = W3 + SUN.down; this.hour0 ??= hourNow; if (!this.turnAt && t > sunset + SUN.after && !this.treat && !this.by.u) this.turnAt = t; const turn = this.turnAt || 1e9;   /* the look back waits until the hands are free */
    // the walk: a soft bend around the end of the log, then the turn out to sea
    const c = this.corner, e = this.along(clampTo(t - W0 - this.late, 0, this.walk)), bend = q => (1 - e) ** 2 * from[q] + 2 * e * (1 - e) * c[q] + e * e * to[q], dir = q => 2 * (1 - e) * (c[q] - from[q]) + 2 * e * (to[q] - c[q]); S.x = bend('x'); S.z = bend('z'); S.y = this.ground(S.x, S.z);
    const go = atan2(dir('x'), -dir('z')); S.th = from.th + wrap(go - from.th) * ss(Math.max(0, W0 - .3), W0 + .5, t); S.th += wrap(to.th - S.th) * ss(W1 - .25, W2 - .2, t); S.d = 0;
    ride.log.t = t; ride.v = 0; { const s = t - (this.led || turn); ride.log.back = (1 - this.gaze.body.k) * Math.max(bell(s, -.8, .9, 11, 12.6), s > 17 ? bell((s - 17) % 19, .2, 1.7, 5.4, 6.8) : 0, this.heard ? bell(t - this.heard, .5, 2.0, 5.2, 6.8) : 0); }   /* with the view, and then again and again for a while: nobody sits with a twisted neck for a minute */
    // the sun: down to where it waits, then to the water
    const waits = this.at.wait ?? SUN.wait, rests = this.at.rest ?? SUN.rest; this.hour = t < W3 ? lerp(this.hour0, Math.min(this.hour0, waits), ss(0, W3, t)) : lerp(Math.min(this.hour0, waits), Math.min(this.hour0, rests), ss(0, SUN.down, t - W3)); this.quiet = t > W2; this.low = t > W3 + SUN.down * .72; this.back = t > turn;
    /* the camera: from behind the rider to behind the log; it breathes a little; then around, with the rider still in the picture, up to the tower */
    const seat = [to.x, this.ground(to.x, to.z) + this.at.seat, to.z], sway = sin(t * .23) * .05, spot = (back, side, up) => [seat[0] - sin(to.th) * back + cos(to.th) * side, seat[1] + up, seat[2] + cos(to.th) * back + sin(to.th) * side];
    const near = ss(W3, sunset + 3, t), more = Math.max(0, (this.far ?? 0) - 2.6), A = spot(lerp(4.3, 3.5, near) + more * .62, lerp(1.25, .95, near) + more * .5 + sway, lerp(1.02, .84, near) + .02 * sin(t * .31)), yawA = to.th + lerp(-1.5, -3.0, near) * R + .006 * sin(t * .17), pitchA = lerp(-2.0, 1.2, near) * R, Q = this.at, B = spot(...Q.eye), aim = atan2(Q.at[0] - B[0], B[2] - Q.at[1]), yawB = aim + (Q.beside + (this.band ? 2.7 : 0)) * R, pitchB = Q.pitch * R;
    const a = soft(.5, W2 + 1.2, t), b = soft(turn, turn + SUN.turn, t + this.skip), c0 = this.cam0, off = c0.off ??= [c0.p[0] - from.x, c0.p[2] - from.z], w0 = atan2(off[0], -off[1]), r0 = hypot(...off), ox = A[0] - to.x, oz = A[2] - to.z, dw = wrap(atan2(ox, -oz) - w0), w = w0 + dw * a, r = lerp(r0, hypot(ox, oz), a), p = [S.x + sin(w) * r, lerp(c0.p[1], A[1], a), S.z - cos(w) * r]; let turnBy = wrap(yawA - c0.yaw); if (Math.abs(dw) > 1.2) turnBy += 2 * PI * Math.round((dw - turnBy) / (2 * PI)); let yaw = c0.yaw + turnBy * a, pitch = lerp(c0.pitch, pitchA, a), fov = lerp(lerp(c0.fov, 50, a), 44, near * a);
    // the look back: around him, so that he stays in the picture all the way, and only then away from him, while the lens grows as long as the distance: he keeps his size, and behind him the tower rises
    if (b > 0) {
      const f = atan2(p[0] - to.x, to.z - p[2]), n = hypot(p[0] - to.x, p[2] - to.z), g = atan2(B[0] - to.x, to.z - B[2]), rB = hypot(B[0] - to.x, B[2] - to.z), away = soft(turn + SUN.turn * .5, turn + SUN.turn * 1.6, t + this.skip), q = lerp(n, rB, away); let way = wrap(g - f), dy = wrap(yawB - yaw); if (way < 0) way += 2 * PI; if (dy < 0) dy += 2 * PI;
      p[0] = to.x + sin(f + way * b) * q; p[1] = lerp(p[1], B[1], b) + Q.over * sin(b * PI); p[2] = to.z - cos(f + way * b) * q; yaw += dy * b; pitch = lerp(pitch, pitchB, Q.over ? away : b); fov = lerp(fov, Q.over ? lerp(fov, Q.fov, away) : 2 * atan(rB * tan(Q.fov * R / 2) / q) / R, b);
    }
    // the break (treat: main.js says that the hands are busy): the view comes closer, from the side, so that the face, the can and the smoke stand before the evening sky. From the other side when somebody sits next to him; after the look back from the front, with the tower (and on Friday the band) beside him
    { const q = this.by, N = Q.near ?? [1.3, 1.85, .66]; if (this.treat && t > W2 + .5) { if (!q.u) { q.front = b > .5; q.side = this.far > 1.6 && !q.front ? -1 : 1; } q.hold = 2.6; } else q.hold = Math.max(0, q.hold - dt); q.u = clampTo(q.u + (q.hold ? dt / 2.6 : -dt / 3), 0, 1);
      if (q.u > 0) { const k = soft(0, 1, q.u), V = q.front ? spot(-2.25, -1.15 * q.side, .56 + sway * .4) : spot(N[0], N[1] * q.side, N[2] + sway * .4), him = atan2(to.x - V[0], V[2] - to.z), other = q.front ? atan2(Q.at[0] - V[0], V[2] - Q.at[1]) : to.th + .10, look = him + clampTo(wrap(other - him), -1, 1) * (q.front ? .5 : .33); for (let i = 0; i < 3; i++) p[i] = lerp(p[i], V[i], k); yaw += wrap(look - yaw) * k; pitch = lerp(pitch, (q.front ? .5 : -2.5) * R, k); fov = lerp(fov, 50, k); } }
    // and now the player: whoever moves the mouse has the view
    const gaze = this.gaze, shot = this.shot ??= {}; if (t > turn && !this.asked) { this.asked = true; if (Math.cos(gaze.now.yaw - yawB) < .75) gaze.ask(); }   /* not when they look that way already */
    const held = gaze.mine; if (held && t > turn && gaze.place.x > .999) this.skip = SUN.turn * 1.6;   /* while the player has the view, the story is already where it wants to go: so it leads there by the shorter way */
    Object.assign(shot, {x: p[0], y: p[1], z: p[2], yaw, pitch, fov}); const sat = ss(W1 - .2, W2, t); gaze.update(dt, {x: S.x - sin(S.th) * .42 * sat, y: S.y + this.at.seat, z: S.z + cos(S.th) * .42 * sat}, shot, {near: soft(0, 1, this.by.u), far: this.far ?? 0, stand: 1 - sat}); if (held && !gaze.mine) this.led = t;   /* he sits that far behind his feet */
    const low = this.ground(shot.x, shot.z) + lerp(.45, this.at.low ?? .45, gaze.place.x); if (shot.y < low) shot.y = low; cam.position.set(shot.x, shot.y, shot.z); cam.fov = shot.fov; cam.up.set(0, 1, 0); cam.lookAt(shot.x + sin(shot.yaw) * cos(shot.pitch), shot.y + sin(shot.pitch), shot.z - cos(shot.yaw) * cos(shot.pitch)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.seated = t > W2 + .9; this.turned = t > turn + SUN.turn * 1.6 + 3; if (this.turnAt) this.until = Math.max(this.until, (this.led || turn) + SUN.stay); this.settled = t > turn + SUN.turn * 1.6 + .5; this.done = this.turnAt > 0 && t > this.until; return S;
  }
}
