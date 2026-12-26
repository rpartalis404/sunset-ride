// WALKING. One clock for the whole body: q counts the steps, the left foot lands at every even number, the right one at every odd one. Feet, hips, shoulders, arms and head read the same clock, so nothing ever has to catch up with anything.
// A foot on the ground keeps its place in the world. The other one flies to where the body will need it at the moment it lands, heel first. The hips ride on the legs: never higher than both feet can be reached with a soft knee.
// The same class takes the skater and the bike rider to the log and the surfer through the water and up the beach, from a stroll to an easy jog.
import {clamp, RAD} from './kit.js';
import {ss, lerp} from '../shared/frame.js';
const {sin, cos, abs, min, max, PI, sqrt, atan2, ceil} = Math, bell = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));
/** from 0 to 1 without a jerk at either end */
export const soft = u => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); };
/** o[k] goes to a new number like something with a weight: it gets going softly and arrives softly. o[v]: its speed, half: seconds */
export const glide = (o, k, v, to, half, dt) => { const w = 1.678 / half, e = Math.exp(-w * dt), d = o[k] - to, j = o[v] + w * d; o[k] = to + (d + j * dt) * e; o[v] = (o[v] - j * w * dt) * e; return o[k]; };
/** seconds for one step at a speed (m/s): long, unhurried steps */
export const pace = v => clamp(1 / (.88 + .75 * v), .355, .64);
/** the ball of the foot this much above the ground when the foot is pitched by h (radians, plus = heel up): it rolls over its toes or its heel. k rounds the change from one to the other */
const over = (h, k) => { const s = sin(h), a = .12 * s, b = -.19 * s, d = (a - b) / 2; return (a + b) / 2 + sqrt(d * d + k * k); }, along = h => (h > 0 ? .12 : -.19) * (1 - cos(h));
/** the way of a foot through the air, 0 to 1: under way at once, as if the hip threw it, and caught shortly before it lands. a, b: until when it gains speed, from when on it loses it */
const thrown = (s, a, b) => { const all = 1 - a / 2 - (1 - b) / 2, r = u => u * u * u * (1 - u / 2); return (s < a ? a * r(s / a) : s < b ? s - a / 2 : all - (1 - b) * r((1 - s) / (1 - b))) / all; };
const REACH = .852, side = [1, -1];                                             // a leg this long still has a soft knee (the bones make .855, and the kit moves the hips when a leg gets longer than that)

const SAME = ['q', 'w', 'wv', 'v', 'gain', 'hurry', 'top', 'dip', 'dipV', 'T', 'j', 'jv', 'lax', 'laxV', 'L', 'climb', 'sunk', 'sunkV', 'going', 'last', 'rest', 'deep'], PLACES = [['x', 'z'], ['bx', 'bz'], ['x0', 'z0'], ['X', 'Z'], ['ox', 'oz']], HIGH = ['y', 'low', 'y0', 'Y', 'oy'], TURNS = ['yaw', 'a0', 'A'];
class Foot { x = 0; y = 0; z = 0; yaw = 0; heel = 0; low = 0; t = 0; up0 = 0; go = false; walk = false; timed = false; fixed = false; high = false; rides = false; aimed = false; more = 0; s = 0; long = .4; lift = .04; n = 0; q0 = 0; q1 = 1; bx = 0; bz = 0; x0 = 0; y0 = 0; z0 = 0; a0 = 0; h0 = 0; hl = 0; X = 0; Y = 0; Z = 0; A = 0; ox = 0; oy = 0; oz = 0; px = 0; py = 0; pz = 0; }
export class Gait {
  constructor() { this.foot = [new Foot(), new Foot()]; this.ramp = [{by: 0, t: 0, long: 0}, {by: 0, t: 0, long: 0}]; this.level = 0; this.ground = (x, z) => 0; this.ahead = [.062, .062]; this.wide = .088; this.U = new Float64Array(2); this.N = new Float64Array(2); this.M = new Float64Array(2); this.clear(); }
  clear() { for (const r of this.ramp) r.by = r.t = r.long = 0; this.level = 0; this.x = this.y = this.z = this.yaw = this.vx = this.vy = this.vz = this.spin = this.push = 0; this.q = 1; this.w = this.wv = 0; this.T = .6; this.v = this.j = this.jv = this.lax = this.laxV = this.L = this.deep = this.climb = 0; this.dt = this.sunk = this.sunkV = this.gain = this.hurry = this.young = this.dip = this.dipV = this.stepping = 0; this.top = 1; this.eager = false; this.going = false; this.last = 1; this.rest = 9; for (let i = 0; i < 2; i++) { const f = this.foot[i]; f.go = f.walk = f.timed = f.fixed = f.high = f.rides = f.aimed = false; f.heel = f.hl = f.yaw = f.more = f.t = f.s = f.n = f.q0 = 0; f.q1 = 1; } }
  /** the feet stand here: ball of the foot and where it points, in the space of the walk */
  put(i, x, y, z, yaw = 0) { const f = this.foot[i]; f.go = f.rides = false; f.x = f.bx = x; f.z = f.bz = z; f.y = f.low = y; f.yaw = yaw; f.heel = f.hl = 0; }
  /** goes on where another walk is right now, with its clock and its feet in the air. x y z turn: where the space of this one lies in the space of the other */
  take(g, x, y, z, turn) {
    const s = sin(turn), c = cos(turn); for (const k of SAME) this[k] = g[k]; for (let i = 0; i < 2; i++) { const f = this.foot[i], o = g.foot[i]; Object.assign(f, o); for (const [a, b] of PLACES) { const X = o[a] - x, Z = o[b] - z; f[a] = X * c - Z * s; f[b] = X * s + Z * c; } for (const k of HIGH) f[k] -= y; for (const k of TURNS) f[k] -= turn; }
  }
  leave(f, long, lift) { f.go = f.timed = true; f.q1 = this.q; f.walk = f.fixed = f.high = f.rides = false; f.s = 0; f.long = long; f.lift = lift; if (f.more) { const a = along(f.heel * RAD), b = along((f.heel + f.more) * RAD); f.x += sin(f.yaw) * (b - a); f.z += cos(f.yaw) * (b - a); f.y += over((f.heel + f.more) * RAD, 0) - over(f.heel * RAD, 0); f.heel += f.more; f.more = 0; } const h = f.heel * RAD, a = along(h); f.x0 = f.x - sin(f.yaw) * a; f.z0 = f.z - cos(f.yaw) * a; f.y0 = f.low; f.a0 = f.yaw; f.h0 = f.heel; f.up0 = max(0, f.y - f.low - over(h, 0)); }
  /** foot i steps to a chosen place, in `long` seconds */
  step(i, x, z, yaw, long, lift) { const f = this.foot[i]; if (f.go) return; this.leave(f, long, lift); f.fixed = true; f.q1 = this.q; f.X = x; f.Z = z; f.A = yaw; }
  /** the same with a leg that swings over something: two points pull the way (a: soon after the start, b: shortly before the end) */
  swing(i, X, Z, yaw, long, ax, ay, az, bx, by, bz) { const f = this.foot[i]; if (f.go) return; this.step(i, X, Z, yaw, long, 0); f.high = true; f.ox = ax; f.oy = ay; f.oz = az; f.px = bx; f.py = by; f.pz = bz; }
  /** the first step: whatever foot is in the air already, or the one that stands further back */
  start() {
    const a = this.foot[0], b = this.foot[1], slow = this.v < .3, X = slow ? sin(this.yaw) : this.vx / this.v, Z = slow ? cos(this.yaw) : this.vz / this.v, back = (a.x - b.x) * X + (a.z - b.z) * Z, i = a.go ? 0 : b.go ? 1 : abs(back) > .04 ? (back < 0 ? 0 : 1) : 1 - this.last, f = this.foot[i], o = this.foot[1 - i], far = .8; let N = ceil(this.q + .3); if ((N & 1) !== i) N++;
    this.q = N - (f.go ? (1 - f.s) * f.long / this.T : .85 * far); if (!f.go) { this.leave(f, .4, 0); f.walk = true; f.timed = false; } f.fixed = f.high = false; if (!f.timed) f.aimed = false; f.q0 = this.q; f.q1 = N; o.n = o.q1 = N - 1; o.hl = o.heel; this.going = true; this.young = 1;
  }
  /** the body has been moved (x y z yaw and their speeds): now the clock and the feet. still: the feet are told where to go by somebody else, or stand under a seat */
  update(dt, still = false) {
    this.dt = dt; const was = this.v, v = this.v = sqrt(this.vx * this.vx + this.vz * this.vz); if (dt > 0) this.gain += (clamp((v - was) / dt, -2, 3) - this.gain) * (1 - 2 ** (-dt / .05)); this.hurry += ((this.going ? .55 * ss(.905, .84, this.top) : 0) - this.hurry) * (1 - 2 ** (-dt / .035)); const turn = 1 - 2 ** (-dt / .09), j = glide(this, 'j', 'jv', ss(1.8, 2.4, v), .12, dt); this.T += (pace(v) * (1 + .18 * this.deep) * lerp(this.calm, 1, j) - this.T) * turn; const T = this.T, L = this.L += (v * T - this.L) * (1 - 2 ** (-dt / .05)), sigma = lerp(1.18, .74, j), F = this.foot; this.rest += dt; this.climb += ((v > .3 ? clamp(this.vy / v, -.5, .5) : 0) - this.climb) * (1 - 2 ** (-dt / .12));
    if (!this.going) { if ((v > .14 || this.eager) && !still) this.start(); } else if (v < .11 && !this.eager) { this.going = false; for (let i = 0; i < 2; i++) { const f = F[i]; if (f.go && !f.timed) { f.timed = true; f.long = (f.q1 - f.q0) * T; } } }
    if (this.going) this.q += dt / T * (1 + this.hurry); { const w = 1.678 / .10, to = this.going ? ss(.10, .85, v) : 0, d = this.w - to, e = Math.exp(-w * dt), k = this.wv + w * d; this.w = to + (d + k * dt) * e; this.wv = (this.wv - k * w * dt) * e; }
    const w = this.w, big = min(1, L / .64) * w;
    for (let i = 0; i < 2; i++) { const f = F[i]; if (f.go) this.fly(f, i, dt, T, L, j, big); else this.stands(f, j, big, dt); if (this.going && !f.go && (this.q - f.n >= sigma || this.q - f.n > .9 && f.heel + f.more > 57) && (!F[1 - i].go || j > .4)) { const n = f.n; this.leave(f, .4, 0); f.walk = true; f.timed = false; f.q0 = this.q; f.q1 = n + 2; } }
    { let up = 0; for (let i = 0; i < 2; i++) { const f = F[i]; if (this.steps && f.go && f.walk && abs(f.Y - f.y0) > .12) up = 1; } this.stepping += (up - this.stepping) * (1 - 2 ** (-dt / .08)); }
    // a foot that will land low or far away: the hips know it before and sink in time
    { let need = 0; for (let i = 0; i < 2; i++) { const f = F[i]; if (!f.go || !f.walk || f.s < .12) continue; const left = (1 - f.s) * (f.timed ? f.long : (f.q1 - f.q0) * T), a = this.yaw + this.spin * left, dx = f.X - .14 * sin(f.A) - this.x - this.vx * left - side[i] * .088 * cos(a), dz = f.Z - .14 * cos(f.A) - this.z - this.vz * left + side[i] * .088 * sin(a), may = f.Y - this.soon(left) + .131 + sqrt(max(.3, REACH * REACH - dx * dx - dz * dz)); need = max(need, min(.16, .924 + .009 - may)); }
      const k = 1.678 / .085, e = Math.exp(-k * dt), d = this.dip - need * w, m = this.dipV + k * d; this.dip = need * w + (d + m * dt) * e; this.dipV = (this.dipV - m * k * dt) * e; }
    if (!this.going && !still && !F[0].go && !F[1].go && this.rest > .03) this.settle(); if (v > .8) this.young = 0;
  }
  /** a foot on the ground: down from the heel, flat, up on the toes; its place does not move */
  stands(f, j, big, dt) { f.t += dt; const u = this.q - f.n, h = f.heel = f.hl * (1 - ss(0, lerp(.115, .05, j), f.t)) + big * lerp(55 * ss(.86, 1.26, u) ** 1.2, 56 * ss(.28, .84, u) ** 1.2, j), a = along(h * RAD); f.y = f.low + over(h * RAD, 0); f.x = f.bx + sin(f.yaw) * a; f.z = f.bz + cos(f.yaw) * a; }
  fly(f, i, dt, T, L, j, big) {
    let left; if (!f.timed) { f.s = clamp((this.q - f.q0) / (f.q1 - f.q0)); left = max(0, f.q1 - this.q) * T; } else { f.s = min(1, f.s + dt / f.long); left = (1 - f.s) * f.long; }
    if (!f.fixed) { const x0 = f.X, z0 = f.Z, a0 = f.A, k = f.aimed ? (1 - 2 ** (-dt / .045)) * (1 - ss(.50, .96, f.s)) : 1; const v = this.v, soon = max(.3, v + this.gain * (left + .4 * T), this.young * 1.1); this.home(f, i, left, this.ahead[i] + (lerp(.52, .34, j) + clamp(this.climb, -.2, .2) * .9) * (this.going ? soon * pace(soon) * (1 + .18 * this.deep) * lerp(this.calm, 1, j) : L)); if (k < 1) { f.X = x0 + (f.X - x0) * k; f.Z = z0 + (f.Z - z0) * k; f.A = a0 + atan2(sin(f.A - a0), cos(f.A - a0)) * k; } f.aimed = true; } f.Y = this.ground(f.X, f.Z);
    const s = f.s, calm = lerp(soft(s), ss(0, 1, s), s); const by = f.Y - f.y0, step = this.steps && abs(by) > .12; let e = step ? 0 : f.walk ? lerp(thrown(s, .27, .78), calm, j) : calm; const k = f.walk ? big : 0, down = 1 - ss(.08, lerp(.62, .80, j), s), kick = f.walk ? k * lerp(13 * bell(s, 0, .13, .13, .42), 14 * bell(s, 0, .26, .32, .70), j) : 16 * bell(s, .05, .3, .3, .62) * min(1, sqrt((f.X - f.x0) ** 2 + (f.Z - f.z0) ** 2) / .35), toes = k * lerp(-20, -5, j) * ss(.48, .92, s), h = f.heel = f.h0 * down + (f.high ? 48 * bell(s, .02, .36, .56, .96) : kick) + toes;
    const up = step && by > 0 ? this.edge(f, .15) : -1, down_ = step && by < 0 ? min(.7, this.edge(f, -.21)) : -1, wait = up >= 0 ? max(0, (.31 - up) / (1 - up)) : 0, rise = up >= 0 ? soft(s / clamp(up + .05, .36, .72)) : down_ >= 0 ? soft((s - down_) / (1 - down_)) : by > 0 ? soft(s / .72) : soft((s - .24) / .76), low = f.low = f.high ? min(f.y0, f.Y) : lerp(f.y0, f.Y, rise), hop = f.walk ? lerp(.030 + this.push, .125, j) * sin(PI * s ** lerp(1, .80, j)) ** 2 + .11 * this.deep * sin(PI * s) ** 2 : f.lift * sin(PI * s) ** 2; f.yaw = f.a0 + atan2(sin(f.A - f.a0), cos(f.A - f.a0)) * soft(s * 1.1);
    if (step) e = thrown(clamp((s - wait) / (1 - wait)), .3, .7); let x = lerp(f.x0, f.X, e), z = lerp(f.z0, f.Z, e), y = low + over(h * RAD, .02 * sin(PI * s)) + hop + f.up0 * (1 - soft(s * 1.2)); if (f.high) { const g = 1 - e, a = g * g * g, b = 3 * g * g * e, c = 3 * g * e * e, d = e * e * e; x = a * f.x0 + b * f.ox + c * f.px + d * f.X; y = a * f.y0 + b * f.oy + c * f.py + d * f.Y + over(h * RAD, .02 * sin(PI * s)); z = a * f.z0 + b * f.oz + c * f.pz + d * f.Z; }
    const a = along(h * RAD); f.x = x + sin(f.yaw) * a; f.z = z + cos(f.yaw) * a; f.y = y; if (s >= 1) { f.go = false; f.bx = f.X; f.bz = f.Z; f.low = f.Y; f.hl = h; f.n = this.going ? f.q1 : this.q; f.t = 0; this.last = i; this.rest = 0; }
  }
  /** the edge of a step between the two places of a foot: the share of the way (as time, 0 to 1, of a soft flight) at which a point `at` meters ahead of the ball comes to it */
  edge(f, at) {
    const X = f.X - f.x0, Z = f.Z - f.z0, l = sqrt(X * X + Z * Z) || 1, half = abs(f.Y - f.y0) * .5; let a = 0, b = 1; for (let i = 1; i <= 8; i++) if (abs(this.ground(f.x0 + X * i / 8, f.z0 + Z * i / 8) - f.y0) > half) { b = i / 8; a = b - 1 / 8; break; } for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (abs(this.ground(f.x0 + X * m, f.z0 + Z * m) - f.y0) > half) b = m; else a = m; }
    const k = clamp(b - at / l, 0, 1); a = 0; b = 1; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (thrown(m, .3, .7) < k) a = m; else b = m; } return b;
  }
  /** nobody puts a foot half under a step or half over its edge: the place moves back until the toes have room, or on until the ball stands well */
  clear_(f) {
    const s = sin(f.A), c = cos(f.A), g = this.ground, h = g(f.X, f.Z), toe = g(f.X + s * .24, f.Z + c * .24) - h, back = g(f.X - s * .24, f.Z - c * .24) - h; let by = 0;
    if (toe > .12) { let a = 0, b = .24; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (g(f.X + s * m, f.Z + c * m) - h > .06) b = m; else a = m; } by = a - .24; } else if (back < -.12 || back > .12) { const room = back > 0 ? .24 : .10; let a = 0, b = .24; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (abs(g(f.X - s * m, f.Z - c * m) - h) > .06) b = m; else a = m; } by = max(0, room - a); }
    f.X += s * by; f.Z += c * by;
  }
  /** on steps the hips do not follow the ground below them. They rise when the foot on the next step takes over: height of the hips' ground now */
  lift(dt) {
    const R = this.ramp; let to = this.level + R[0].by + R[1].by; for (let i = 0; i < 2; i++) { const f = this.foot[i], r = R[i], left = (f.q1 - this.q) * this.T; if (f.go && f.walk && r.long === 0 && left < .07) { const by = f.Y - to; if (abs(by) > .03) { r.by = by; r.t = 0; r.long = .22 + .36 * min(1, abs(by) / .3); to += by; } } }
    let y = this.level; for (let i = 0; i < 2; i++) { const r = R[i]; if (r.long === 0) continue; r.t += dt; y += r.by * soft(r.t / r.long); if (r.t >= r.long) { this.level += r.by; r.by = 0; r.long = 0; } }
    if (R[0].long + R[1].long === 0) { const f = this.foot[this.last]; if (!f.go) { const d = (f.low - this.level) * (1 - 2 ** (-dt / .12)); this.level += d; y += d; } } return y;
  }
  /** the height of the hips' ground in so many seconds */
  soon(left) { const [a, b] = this.ramp; if (a.long + b.long === 0) return this.y + this.vy * left; let y = this.level; if (a.long) y += a.by * soft((a.t + left) / a.long); if (b.long) y += b.by * soft((b.t + left) / b.long); return y; }
  /** where foot i belongs in `soon` seconds; far: so much ahead of the hips it will come down */
  home(f, i, soon, far) { const a = this.yaw + clamp(this.spin * soon, -.8, .8), s = sin(a), c = cos(a), x = side[i] * lerp(this.wide, lerp(.060, .074, this.j), this.w); const v = this.v, more = .5 * soon * soon * max(this.young * 1.6, clamp(this.gain, -v / max(.1, soon), 2 * v)), slow = v < .3, b = this.steps ? clamp(this.spin * soon * .5, -.5, .5) : 0, S = sin(b), C = cos(b), X0 = slow ? s : this.vx / v, Z0 = slow ? c : this.vz / v, X = X0 * C + Z0 * S, Z = Z0 * C - X0 * S, way = v * soon + more; f.X = this.x + X * way + c * x + s * far; f.Z = this.z + Z * way - s * x + c * far; f.A = a + side[i] * this.out; if (this.steps) this.clear_(f); }
  calm = 1.05; out = .10; steps = false;                                                      // steps: there may be edges in the ground here
  /** on the spot: a foot that stands badly is set down again, the worse one first */
  settle() { let worst = .06, w = -1; for (let i = 0; i < 2; i++) { const f = this.foot[i]; this.home(f, i, .25, this.ahead[i]); const e = sqrt((f.X - f.bx) ** 2 + (f.Z - f.bz) ** 2) + abs(atan2(sin(f.A - f.yaw), cos(f.A - f.yaw))) * .22; if (e > worst) { worst = e; w = i; } } if (w >= 0) { this.leave(this.foot[w], .42, .045); this.foot[w].q1 = this.q; } }
  /** the feet into the pose. dx dz, turn: the pose's own space, when that is not the space of the walk */
  feet(p, low) { for (let i = 0; i < 2; i++) { const f = this.foot[i], a = p.at[i], q = p.f[i]; if (low) low[i] = f.low; p.step[i] = 1; a[0] = f.x; a[1] = f.y; a[2] = f.z; q[3] = 90 + f.yaw / RAD; q[4] = f.heel + f.more; q[5] = 0; } }
  /** the hips come down until both legs reach their feet with a soft knee; a foot in the air gives way itself, until it is about to land. x y z yaw: the root of the pose in the space of p.at */
  fit(p, x, y, z, yaw, w = 1) {
    const s = sin(yaw), c = cos(yaw), t = (p.pelvis[0] - 90) * RAD, r = p.pelvis[2] * RAD, U = this.U, N = this.N, M = this.M; let top = 9; for (let i = 0; i < 2; i++) {
      // the leg behind stays long, and the heel comes up as far as it needs for that: this is what pushes the body on
      { const f = this.foot[i]; f.more = 0; if (!f.go && this.w > .01) { const m = f.heel, l0 = along(m * RAD), o0 = over(m * RAD, 0), at = p.at[i], b = (p.f[i][3] - 90) * RAD, e = side[i] * .088, X = at[0] - sin(b) * l0 - x, Z = at[2] - cos(b) * l0 - z, A = s * X + c * Z - p.hip[2] + e * sin(t) + .12 * cos(b - yaw), B = c * X - s * Z - p.hip[0] - e * cos(t) + .12 * sin(b - yaw), H = p.hip[1] - .02 + e * sin(r) + y - at[1] + o0, behind = ss(.02, -.16, A - .238) * this.w;
        if (behind > 0) { let h = max(5, m) * RAD; for (let n = 0; n < 4; n++) { const S = sin(h), C = cos(h), a = A - .238 * C + .094 * S, u = H - .238 * S - .094 * C, g = a * a + u * u + B * B - REACH * REACH, d = 2 * (a * (.238 * S + .094 * C) + u * (.094 * S - .238 * C)); h = clamp(h - g / min(d, -.05), -.5, 1.05); }
          const n = h / RAD, up = min(60, (m + n + sqrt((m - n) * (m - n) + 9)) / 2); f.more = max(0, (up - m) * behind); const q = (m + f.more) * RAD, l = along(q) - l0, o = over(q, 0) - o0; at[0] += sin(b) * l; at[1] += o; at[2] += cos(b) * l; p.f[i][4] = m + f.more; f.x += sin(f.yaw) * l; f.y += o; f.z += cos(f.yaw) * l; } } }
      const f = this.foot[i], a = p.at[i], h = p.f[i][4] * RAD, b = (p.f[i][3] - 90) * RAD, g = .094 * sin(h) - .118 * cos(h), X = a[0] + sin(b) * g - x, Z = a[2] + cos(b) * g - z, up = a[1] + .094 * cos(h) + .118 * sin(h) - y + .02 - side[i] * .088 * sin(r), u = U[i] = c * X - s * Z - p.hip[0] - side[i] * .088 * cos(t), n = N[i] = s * X + c * Z - p.hip[2] + side[i] * .088 * sin(t), d = u * u + n * n, m = up + sqrt(max(.04, REACH * REACH - d)) + (f.go && f.walk ? .22 * bell(f.s, 0, .34, .40, 1) : 0); M[i] = up; top = i ? (top + m - sqrt((top - m) ** 2 + 2e-4)) / 2 : m; }
    this.top = top; const e = p.hip[1] - top, want = w * (e + sqrt(e * e + 2.6e-4)) / 2, dt = this.dt; if (want >= this.sunk || !dt) { this.sunkV = dt ? clamp((want - this.sunk) / dt, 0, .4) : 0; this.sunk = want; } else { const k = 1.678 / .05, x = Math.exp(-k * dt), d = this.sunk - want, j = this.sunkV + k * d; this.sunk = max(want, want + (d + j * dt) * x); this.sunkV = (this.sunkV - j * k * dt) * x; } p.hip[1] -= this.sunk;   // down at once, and up again like something with a weight
    for (let i = 0; i < 2; i++) { const f = this.foot[i]; if (!f.go || !f.walk) continue; const l = p.hip[1] - M[i], far = sqrt(max(.01, (REACH + .003) ** 2 - l * l)), d = sqrt(U[i] * U[i] + N[i] * N[i]), o = d - far; if (o < -.06 || d < .05) continue; const by = -(o + sqrt(o * o + 2e-4)) / 2 / d * bell(f.s, 0, .12, .88, 1), u = U[i] * by, n = N[i] * by; p.at[i][0] += c * u + s * n; p.at[i][2] += c * n - s * u; }
  }
  /** everything above the feet. carry: the right arm has something under it. loose: how much swing (1 = a cool walk) */
  stride(p, carry = 0, loose = 1) {
    const {q, w, j, climb} = this, k = w * min(1, this.L / .66), a = q * PI, s = sin(a - .14), c = cos(a - .06), up = 2 * a, run = j * w, stroll = (1 - j) * w;
    p.hip[0] += (.021 * stroll + .010 * run) * s * loose; p.hip[1] += .0435 + .024 * stroll - this.dip - .015 * k * (1 - j) * cos(up - .45) - run * (.020 + .024 * cos(up - 2.2)); p.hip[2] += .010 * k * sin(up - .9) - .012 * run;
    p.pelvis[0] -= 8 * k * c * loose; p.pelvis[1] += -2.5 * (1 - run) - 1.8 * stroll + 3.5 * run + clamp(climb * 45, -5, 12) * w + 1.2 * k * cos(up - 1.2); p.pelvis[2] += lerp(3.4, 4.2, j) * k * s * loose;
    p.chest[0] += (14 * stroll + 16 * run) * min(1, this.L / .5) * cos(a - .26) * loose; p.chest[1] += .5 * run - 4.2 * stroll + 1.0 * k * cos(up - 1.9); p.chest[2] -= lerp(4.2, 7.4, j) * k * sin(a - .34) * loose; p.gaze[1] += 1.7 * k * cos(up - 1.5) + 2 * stroll; p.gaze[2] -= 1.4 * k * s;
    // the arms hang from the shoulders and swing like two pendulums, the forearm a little later than the upper arm
    const lax = glide(this, 'lax', 'laxV', run, .20, this.dt); for (let i = 0; i < 2; i++) { const free = i ? 1 - carry : 1; if (free <= 0) continue; const e = i ? 1 : -1, g = e * cos(a - .24), f = e * cos(a - .80), A = (lerp(-9, -16, lax) + (lerp(17, 24, j) * g) * k * loose + 3 * i) * RAD, B = (lerp(31, 60, lax) + (lerp(6, 13, j) * f) * k * loose) * RAD, h = p.h[i], y = .27 * cos(A) + .25 * cos(A + B), z = .27 * sin(A) + .25 * sin(A + B), x = .072 + .014 * lax - (.018 + .03 * j) * g * k, l = sqrt(x * x + y * y + z * z), long = l < .416 ? 1 : (.416 - .091 * Math.log(max(.02, 1 - (l - .416) / .091))) / l; h[0] = lerp(h[0], side[i] * (.155 + x * long), free); h[1] = lerp(h[1], -.019 - y * long, free); h[2] = lerp(h[2], z * long, free); p.curl[i] = lerp(p.curl[i], .42 + .08 * g * k + .3 * lax, free); }
  }
}
/** The same for a body whose place somebody else draws, in the space of the world. o: {x, y, z, fx, fz}; ground(x, z): height of the ground there */
export class Tread extends Gait {
  constructor() { super(); this.on = false; this.hop = 0; }
  /** a, b: the feet now, in the rider's own space. hop: both leave the board, the right one first */
  begin(o, a, b, v, hop) { this.clear(); this.on = true; this.x = o.x; this.y = o.y; this.z = o.z; this.yaw = atan2(o.fx, o.fz); this.vx = o.fx * v; this.vz = o.fz * v; for (let i = 0; i < 2; i++) { const k = i ? b : a; this.put(i, o.x + o.fz * k.x + o.fx * k.z, o.y + k.y, o.z - o.fx * k.x + o.fz * k.z, this.yaw); } this.hop = hop ? .08 : 0; if (hop) this.leave(this.foot[1], .26, .13); }
  update(dt, o, ground) {
    const k = 1 - 2 ** (-dt / .035), yaw = atan2(o.fx, o.fz), by = atan2(sin(yaw - this.yaw), cos(yaw - this.yaw)); this.vx += ((o.x - this.x) / dt - this.vx) * k; this.vy += ((o.y - this.y) / dt - this.vy) * k * .5; this.vz += ((o.z - this.z) / dt - this.vz) * k; this.spin += (by / dt - this.spin) * k; this.x = o.x; this.y = o.y; this.z = o.z; this.yaw += by; this.ground = ground;
    if (this.hop > 0 && (this.hop -= dt) <= 0) this.leave(this.foot[0], .28, .14); super.update(dt, this.hop > 0);
  }
  /** the body has been put down somewhere else (the picture melts): the walk goes on there in the middle of its step */
  moved(o, dt, ground) {
    const turn = atan2(o.fx, o.fz) - this.yaw, s = sin(turn), c = cos(turn), X = this.x, Z = this.z, dy = o.y - this.y, u = this.vx; this.vx = u * c + this.vz * s; this.vz = this.vz * c - u * s; for (const f of this.foot) { for (let i = 0; i < PLACES.length; i++) { const [a, b] = PLACES[i], x = f[a] - X, z = f[b] - Z; f[a] = o.x + x * c + z * s; f[b] = o.z + z * c - x * s; } for (let i = 0; i < HIGH.length; i++) f[HIGH[i]] += dy; for (let i = 0; i < TURNS.length; i++) f[TURNS[i]] += turn; const by = f.go ? ground(f.x0, f.z0) - f.y0 : ground(f.bx, f.bz) - f.low; f.y0 += by; if (!f.go) { f.y += by; f.low += by; } }
    this.yaw += turn; this.x = o.x - this.vx * dt; this.z = o.z - this.vz * dt; this.y = o.y - this.vy * dt;
  }
  /** into the pose, in the rider's own space */
  feet(p, o) { for (let i = 0; i < 2; i++) { const f = this.foot[i], a = p.at[i], q = p.f[i], dx = f.x - o.x, dz = f.z - o.z; p.step[i] = 1; a[0] = dx * o.fz - dz * o.fx; a[1] = f.y - o.y; a[2] = dx * o.fx + dz * o.fz; q[3] = 90 + (f.yaw - this.yaw) / RAD; q[4] = f.heel + f.more; q[5] = 0; } }
}
