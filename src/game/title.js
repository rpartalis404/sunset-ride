// THE START, the picture: one shot that holds everything. The west side from above and behind Sutro Tower; three small people wait in it. The start screen (start.js) says whom the camera flies down to, and a ride begins in the same shot.
// Every moment that was found on an earlier ride is one more stop: its small light on the map, a rider who waits beside it, a ride that starts there.
//   const title = new Title(places, ground)     title.open(who, found, at)     title.to(stop, face): -1 the wide picture, 0.. the three and the lights     each frame: title.update(dt, cam, S) after the ride's own camera     title.go()     title.on, title.leg, title.stops
//   a stop: {place, hour: where the sun stands, S: where the rider sits {x, y, z, th, s}, found: its row of the table, or nothing for the three people}
//   title.cut: somebody chose another one while the camera was on its way. Then the picture melts: main.js copies it, calls title.skip() and lets it fade
import {lerp, ss, clampTo, R} from '../shared/frame.js';
import {SUN} from './ending.js';
const {sin, cos, atan2, asin, atan, tan, hypot, abs, max, min, PI} = Math, wrap = a => atan2(sin(a), cos(a)), soft = t => { t = clampTo(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }, near = (x, to, half, dt) => to + (x - to) * 2 ** (-dt / half);
export const WIDE = {eye: [3925, 455, 345], at: [-1500, 40, -820], fov: 46}; if (typeof window !== 'undefined') window.__wide = WIDE;
// where the camera sits beside each of them, in the rider's own space (x to the left, y up, z ahead), and what it looks at. face: from the front, to see who it is. The words stand on the right half: SIDE is how far left of the middle the rider is seen
export const SEATS = {
  street: {eye: [-2.7, 1.12, 2.5], look: [.15, .78, 0], fov: 42, face: {eye: [-1.75, .98, 2.15], look: [.05, .74, 0], fov: 38}},
  sea: {eye: [1.75, 1.2, -3.7], look: [-.25, .66, .6], fov: 46, side: .56, face: {eye: [1.25, .92, 2.5], look: [0, .62, 0], fov: 38}},
  park: {eye: [2.7, 1.45, -3.5], look: [-.3, 1.08, .4], fov: 44, face: {eye: [1.6, 1.38, 2.5], look: [0, 1.22, .1], fov: 40}}}, SIDE = .44;
// beside a found moment it looks the way the rider will go: the thing itself lies ahead
const BESIDE = {street: {eye: [1.75, 1.42, -3.9], look: [-.75, 1.02, 1.5], fov: 48}, park: {eye: [1.7, 1.5, -3.9], look: [-.6, 1.1, 1.5], fov: 48}, sea: {eye: [1.9, 1.15, -4.2], look: [.2, .85, .9], fov: 48}}, NOON = SUN.start;   // NOON: the sun of the title, and of the start of every ride
const pose = (p, a, fov) => { const dx = a[0] - p[0], dy = a[1] - p[1], dz = a[2] - p[2], l = hypot(dx, dy, dz); return {p, yaw: atan2(dx, -dz), pitch: asin(dy / l), fov}; };
export const poseOf = cam => { const m = cam.matrixWorld.elements; return {p: cam.position.toArray(), yaw: atan2(-m[8], m[10]), pitch: asin(clampTo(-m[9], -1, 1)), fov: cam.fov}; };
export const put = (cam, o) => { const {p, yaw, pitch, fov} = o; cam.position.set(p[0], p[1], p[2]); cam.fov = fov; cam.up.set(0, 1, 0); cam.lookAt(p[0] + sin(yaw) * cos(pitch), p[1] + sin(pitch), p[2] - cos(yaw) * cos(pitch)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
/** a flight: out of the trees straight up, over the city, and down on the next one like a crane. In between the eye follows the ground it flies to; low: 1 for a place on the ground, 0 for the wide picture */
const fly = (a, b, k) => {
  const e = soft(k), far = hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]), over = q => q.low ? min(.34 * far, 380) : .04 * far, back = (q, o) => [q.p[0] - sin(q.yaw) * o * .30 * q.low, q.p[1] + o, q.p[2] + cos(q.yaw) * o * .30 * q.low], A = back(a, over(a)), B = back(b, over(b)), u = 1 - e, p = [0, 1, 2].map(i => u * u * u * a.p[i] + 3 * u * u * e * A[i] + 3 * u * e * e * B[i] + e * e * e * b.p[i]), mid = 4 * e * u;
  return {p, yaw: a.yaw + wrap(b.yaw - a.yaw) * e, pitch: lerp(a.pitch, b.pitch, e) - .30 * mid * ss(400, 2600, far) - .16 * (b.low * ss(.55, .85, e) * ss(1, .93, e) + a.low * ss(.45, .15, e) * ss(0, .07, e)), fov: lerp(a.fov, b.fov, e)}; };
/** a few steps around the same person, from one seat to the other */
const round = (a, b, e) => { const c = b.c, ball = p => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], r = hypot(x, y, z); return [r, atan2(x, -z), y / r]; }, A = ball(a.p), B = ball(b.p), r = lerp(A[0], B[0], e) + .5 * e * (1 - e), az = A[1] + wrap(B[1] - A[1]) * e, h = lerp(A[2], B[2], e), k = Math.sqrt(1 - h * h); return {p: [c[0] + sin(az) * k * r, c[1] + h * r, c[2] - cos(az) * k * r], yaw: a.yaw + wrap(b.yaw - a.yaw) * e, pitch: lerp(a.pitch, b.pitch, e), fov: lerp(a.fov, b.fov, e)}; };
export class Title {
  constructor(places, ground) { this.places = places; this.ground = ground; this.order = ['street', 'sea', 'park'].filter(n => places[n]); this.stops = this.order.map(place => ({place, hour: NOON, S: null})); this.on = false; this.t = 0; this.going = -1; this.since = 1e9; this.hour = NOON; this.who = 0; this.u = 1; this.T = 1; this.goal = -1; this.face = false; this.cut = false; this.wideness = 1.6; this.leg = {a: null, b: null, ka: -1, kb: -1, fa: false, fb: false, u: 1}; }
  /** who: the one that gets up when somebody says go. at: where the camera begins (-1: the wide picture) */
  open(who = 0, found = [], at = -1) { this.stops = [...this.order.map(place => ({place, hour: NOON, S: {...this.places[place].runner.shown}})), ...found]; Object.assign(this.leg, {ka: at, kb: at, fa: false, fb: false, u: 1}); Object.assign(this, {on: true, t: 0, idle: 0, going: -1, who: who % this.stops.length, u: 1, goal: at, face: false, cut: false, since: 1e9, hour: NOON}); this.names(); }
  get name() { return this.stops[this.who].place; }
  /** the stop the camera rests beside, or null while it is on its way or in the wide picture */
  get beside() { const L = this.leg; return this.on && this.going < 0 && this.u >= 1 && L.kb >= 0 ? this.stops[L.kb] : null; }
  /** 1 in the wide picture, 0 as soon as the camera is away from it */
  get wide() { const L = this.leg, a = L.ka < 0, b = L.kb < 0, u = this.u; return u >= 1 ? +b : a && b ? 1 : a ? 1 - ss(0, .4, u) : b ? ss(.6, 1, u) : 0; }
  names() { const L = this.leg; L.a = L.ka < 0 ? null : this.stops[L.ka].place; L.b = L.kb < 0 ? null : this.stops[L.kb].place; L.a ??= L.b === 'sea' ? 'sea' : 'street'; L.b ??= L.a === 'sea' ? 'sea' : 'street'; }
  /** the camera flies to this one. On its way it turns back, or the picture melts */
  to(k, face = false) { if (!this.on || this.going >= 0) return; this.idle = 0; if (k >= 0) this.who = k; this.goal = k; this.face = face && k >= 0; const L = this.leg; if (this.u >= 1 || k === L.kb) { this.cut = false; return; } if (k === L.ka && this.u < .3) { [L.ka, L.kb, L.fa, L.fb] = [L.kb, L.ka, L.fb, L.fa]; this.u = 1 - this.u; this.names(); } else this.cut = true; }
  /** behind the melting picture: straight into the last part of the flight */
  skip() { this.cut = false; const L = this.leg, k = this.goal; Object.assign(L, {ka: k < 0 ? L.kb : -1, fa: false, kb: k, fb: this.face}); this.u = k < 0 ? .74 : .66; this.T = 3.6; this.names(); }
  seat(k, face = false) {
    if (k < 0) { const t = this.t, w = WIDE; return {...pose([w.eye[0] - 5 * sin(t * .05), w.eye[1] + 2.4 * sin(t * .071), w.eye[2] + 6 * sin(t * .043)], w.at, w.fov), low: 0}; }
    const o = this.stops[k], n = o.place, S = o.found && n === 'sea' && this.places.sea.sits === o ? this.places.sea.runner.shown : o.S, q = (o.found ? BESIDE : SEATS)[n], s = face && q.face || q, f = [sin(S.th), -cos(S.th)], P = q => [S.x - cos(S.th) * q[0] + f[0] * q[2], S.y + q[1], S.z - sin(S.th) * q[0] + f[1] * q[2]], t = this.t, e = P([s.eye[0] + .07 * sin(t * .21), s.eye[1] + .03 * sin(t * .27), s.eye[2] + .06 * sin(t * .17)]);
    e[1] = max(e[1], this.ground(n, e[0], e[2], S.s) + .5); const l = pose(e, P(s.look), s.fov); l.yaw += atan((s.side ?? SIDE) * tan(s.fov / 2 * R) * min(this.wideness, 1.9)); return {...l, low: 1, c: [S.x, S.y + .9, S.z]};
  }
  go() { if (this.going >= 0) return false; this.going = 0; this.idle = 0; this.cut = false; return true; }
  /** a second press while the camera is still on its way: straight to the ride (main.js lets the picture melt, then calls there()) */
  hurry() { if (this.on && this.going > .6 && this.long && this.going < this.long - .4) this.asked = true; }
  there() { this.asked = false; if (this.going >= 0 && this.long) this.going = this.long; }
  /** S: the drawn state of the one who rides away. cam holds what the ride's own camera wants */
  update(dt, cam, S) {
    this.t += dt; this.idle += dt; this.wideness = cam.aspect; if (this.going < 0) {
      const L = this.leg; this.u = min(1, this.u + dt / this.T); if (this.u >= 1 && (this.goal !== L.kb || this.face !== L.fb)) { L.ka = L.kb; L.fa = L.fb; L.kb = this.goal; L.fb = this.face; this.T = L.ka === L.kb ? 1.7 : 3.6; this.u = min(1, dt / this.T); this.names(); }
      const u = this.u, b = this.seat(L.kb, L.fb), a = u < 1 ? this.seat(L.ka, L.fa) : b, q = u >= 1 ? b : L.ka === L.kb ? round(a, b, soft(u)) : fly(a, b, u); L.u = soft(u); this.hour = lerp(L.ka < 0 ? NOON : this.stops[L.ka].hour, L.kb < 0 ? NOON : this.stops[L.kb].hour, L.u); put(cam, q); this.from = null; this.now = q; return;
    }
    this.hour = near(this.hour, this.stops[this.who].hour, .5, dt);
    // somebody goes: the camera swings around them, from wherever it was, into its place behind
    const F = poseOf(cam), c = [S.x, S.y + .9, S.z]; this.from ??= {...this.now, c}; this.last = this.going; const A = this.from, T = this.long ??= clampTo(1.5 + .52 * Math.log(max(1, hypot(A.p[0] - c[0], A.p[1] - c[1], A.p[2] - c[2]))), 2.2, 5.4); this.going += dt; const k = soft(this.going / T);
    const ball = (p, o) => { const x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2], r = hypot(x, y, z); return [r, atan2(x, -z), asin(clampTo(y / r, -1, 1))]; }, a = ball(A.p, A.c), b = ball(F.p, c), r = a[0] ** (1 - k) * b[0] ** k, az = a[1] + wrap(b[1] - a[1]) * k, el = lerp(a[2], b[2], k) + max(0, 1.02 - lerp(a[2], b[2], k)) * ss(25, 160, a[0]) * ss(.12, .5, k) * ss(1, .80, k), p = [c[0] + sin(az) * cos(el) * r, c[1] + sin(el) * r, c[2] - cos(az) * cos(el) * r];
    const to = pose(p, c, 50), w1 = soft(k * 2.1), w2 = soft((k - lerp(.55, .80, ss(25, 160, a[0]))) / lerp(.45, .20, ss(25, 160, a[0]))); let yaw = A.yaw + wrap(to.yaw - A.yaw) * w1, pitch = lerp(A.pitch, to.pitch, w1); yaw += wrap(F.yaw - yaw) * w2; pitch = lerp(pitch, F.pitch, w2);
    put(cam, {p, yaw, pitch, fov: lerp(A.fov, F.fov, k)}); if (this.going >= T) { this.on = false; this.since = 0; this.from = this.long = null; }
  }
}
