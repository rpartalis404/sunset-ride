// ON FOOT, AND THE END OF EVERY RIDE: off the board or the bike, the last steps through the sand, turning around, sitting down on the log, and the quiet life there. Shared by all riders.
// The game moves S and says in ride.log = {t, seat, back, walk} how far it is. Here the feet take their steps from the way S really goes, and stand still while they carry.
import {BASE, copy, blank, blend} from './moves.js';
import {v3, m4, qof, q4, clamp, ONE, RAD} from './kit.js';
import {Gait} from './gait.js';
import {ss, lerp} from '../shared/frame.js';
const {sin, cos, abs, min, max, PI, sqrt, atan2} = Math, bell = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));

/** the times that the game keeps: stepping off, then the walk, then turning around and sitting down */
export const OFF = .9, DOWN = 1.1, FOLLOW = .11, GLIDE = .13, TURN = [-.80, .32], LAG = .24;
/** The two trunks as they are drawn: so much higher than the game's place is the wood under the rider, under the can, the burrito, the lighter and the tin; and so far ahead of the root the feet stand, clear of the round front. In meters. tools/checks/body.mjs measures them again */
export const WOOD = {log: {seat: .090, can: .088, food: .082, lighter: .092, tin: .094, feet: [.115, .175]}, tower: {seat: .058, can: .059, food: .047, lighter: .051, tin: .055, feet: [.155, .205]}}, FLAT = {seat: 0, can: 0, food: 0, lighter: 0, tin: 0, feet: [.05, .13]}, woodOf = log => WOOD[log?.name] ?? FLAT;
/** the walk to the log. Everything in here is in the space of the place where the ride stopped (+x left, +z ahead), so feet, board and bike keep their place in the world by themselves */
export class Ashore extends Gait {
  constructor() { super(); this.on = false; this.glide = new Float64Array(4); this.px = this.pz = this.pvx = this.pvz = this.tx = this.ty = this.tz = this.run = this.down = 0; this.fresh = false; this.S = blank(); this.o = {x: 0, y: 0, z: 0, th: 0, fx: 0, fz: -1}; this.now = this.o; this.sand = (x, z) => 0; this.ground = (x, z) => this.at(x, z, this.now); this.wood = FLAT; this.aside = 0; this.early = .02; this.turn = this.nod = this.lag = this.lagV = 0; this.bus = false; }
  /** S: where the ride stopped. feet: [x, z, height above the ground] of each foot. dx dz: how far from S the body is; vx vz: how fast it still moves; sx sz: how fast S itself goes on. All in this space.
   *  run: something with wheels is under the body. It needs so many seconds' worth of its speed to come to a stand, and stays there: this.run meters ahead of S, until the walk takes the body back */
  begin(S, feet, sand, dx = 0, dz = 0, vx = 0, vz = 0, sx = 0, sz = 0, run = false) {
    const g = this.glide, o = this.o, w = 1.678 / GLIDE; o.x = S.x; o.y = S.y; o.z = S.z; o.th = S.th; o.fx = sin(S.th); o.fz = -cos(S.th); this.sand = sand; this.clear(); this.on = true; this.t = 0; this.sat = -9; this.aside = this.lag = this.lagV = 0; this.early = .02; this.run = run ? 2 * vz / w : 0;
    this.px = this.pz = this.tx = this.tz = this.ty = 0; this.pvx = sx; this.pvz = sz; this.fresh = true; g[0] = dx; g[1] = dz - this.run; g[2] = vx - sx; g[3] = vz - sz; this.x = dx; this.z = dz; this.vx = vx; this.vz = vz; for (let i = 0; i < 2; i++) { const [x, z, y = 0] = feet[i]; this.put(i, x, y, z); this.foot[i].rides = run; }
  }
  /** how far the board or the bike has rolled on by now */
  get rolled() { return this.run + (this.run ? this.glide[1] : 0); }
  /** the ground at z ahead of the place where the ride stopped, against that place */
  under(z) { const o = this.o; return clamp(this.sand(o.x + o.fx * z, o.z + o.fz * z) - this.sand(o.x, o.z), -.1, .1); }
  /** a foot that still stands on what rolls */
  ride(i, x, z, y) { const f = this.foot[i]; if (f.rides) { this.put(i, x, y, z + this.rolled); f.rides = true; } }
  /** S: the place under the body now. log: what the game says about the end. The body follows S like somebody with a weight: its speed never jumps, whatever S does */
  update(dt, S, log) {
    const g = this.glide, gw = 1.678 / GLIDE, ge = Math.exp(-gw * dt), off = log.off ?? OFF; if (this.fresh) { g[0] += this.pvx * dt; g[1] += this.pvz * dt; } for (let i = 0; i < 2; i++) { const j = g[i + 2] + gw * g[i]; g[i] = (g[i] + j * dt) * ge; g[i + 2] = (g[i + 2] - j * gw * dt) * ge; }
    const bus = log.name === 'bus'; if (bus) { const [a, b] = this.foot, high = a.go && abs(a.Y - a.y0) > .12 || b.go && abs(b.Y - b.y0) > .12 || abs(a.low - b.low) > .12; this.follow('lag', 'lagV', high ? LAG : 0, high ? .15 : .34, dt); }   // at a step somebody slows down for a moment
    this.wood = woodOf(log); this.now = S; const o = this.o, dx = S.x - o.x, dz = S.z - o.z, t = this.t = log.t, down = this.down = t - off - log.walk, back = this.run * (1 - ss(off + .1, off + max(.8, log.walk * .7), t)), X = dx * o.fz - dz * o.fx + this.aside * cos(this.yaw) - this.lag * sin(this.yaw), Z = dx * o.fx + dz * o.fz - this.aside * sin(this.yaw) - this.lag * cos(this.yaw) + back; this.sat = down - DOWN; this.high = S.y;
    if (this.fresh) { this.fresh = false; this.px = X; this.pz = Z - this.run; } else { this.track('px', 'pvx', X, (X - this.tx) / dt, FOLLOW, dt); this.track('pz', 'pvz', Z - this.run, (Z - this.run - this.tz) / dt, FOLLOW, dt); } this.tx = X; this.tz = Z - this.run; this.x = this.px + g[0]; this.z = this.pz + this.run + g[1]; this.vx = this.pvx + g[2]; this.vz = this.pvz + g[3]; { const Y = S.y - o.y; if (bus) { const y = this.lift(dt); this.vy = (y - this.y) / dt; this.y = y; } else this.track('y', 'vy', Y, (Y - this.ty) / dt, .10, dt); this.ty = Y; }
    { const e = this.place = log.place ?? S, a = o.th - S.th, b = a + ss(...TURN, down) * atan2(sin(o.th - e.th - a), cos(o.th - e.th - a)); this.follow('yaw', 'spin', this.yaw + atan2(sin(b - this.yaw), cos(b - this.yaw)), .10, dt); const x = e.x - o.x, z = e.z - o.z; this.ex = x * o.fz - z * o.fx; this.ez = x * o.fx + z * o.fz; this.ea = this.yaw + atan2(sin(o.th - e.th - this.yaw), cos(o.th - e.th - this.yaw)); this.left = -down + .16; }
    this.eager = t < off + .6 && down < 0; this.bus = this.steps = log.name === 'bus'; super.update(dt, t < off - this.early || down > .5 + DOWN); return this;
  }
  /** where the eyes go on the way: first back to what was left there (back 0) or out to sea, then out to sea, at last down to the seat. this.turn: degrees to the left of straight ahead, this.nod: up. The chest goes along a little */
  eyes(log, back = 1) { this._eyes(log, back); const g = log.gaze; if (g?.k > 0) { const a = this.o.th - g.yaw - this.yaw; this.turn = lerp(this.turn, clamp(atan2(sin(a), cos(a)) / RAD, -76, 76), g.k); this.nod = lerp(this.nod, g.nod, g.k); } }   // and where the player looks (game/gaze.js)
  _eyes(log, back) {
    if (log.name === 'bus') { this.turn = clamp(this.spin * 9, -20, 20) + 3 * sin(this.o.x + this.x * 1.7); this.nod = -13 * this.stepping; return; }   // around the corner the head goes first, and down to the step before the foot does
    const o = this.o, e = this.place, k = (this.t - (log.off ?? OFF)) / log.walk, sea = clamp(atan2(sin(o.th - e.th - this.yaw), cos(o.th - e.th - this.yaw)) / RAD, -74, 74), X = this.ex - this.x, Z = this.ez - this.z, b = atan2(X, Z) - this.yaw, at = clamp(atan2(sin(b), cos(b)) / RAD, -50, 50) * ss(.35, .9, sqrt(X * X + Z * Z)), a = atan2(-this.x, this.rolled - this.z) - this.yaw, left = clamp(atan2(sin(a), cos(a)) / RAD, -84, 84), one = bell(k, .08, .22, .30, .46), two = bell(k, .44, .60, .74, .88), last = ss(.80, .96, k) * (1 - ss(.1, .7, this.down)), small = 5 * sin(this.t * 1.1);
    this.turn = lerp(lerp(lerp(small, back ? sea * .8 : left, one), sea, two), at, last); this.nod = -(back ? 0 : 16) * one - 20 * last;
  }
  /** the last steps know the seat already: a foot that lands after the walk is over comes down where it will stand while sitting */
  home(f, i, soon, far) { const w = ss(this.left - .16, this.left + .12, soon), s = i ? -1 : 1; super.home(f, i, soon, far); if (w <= 0) return; const a = this.ea, x = s * .125, on = this.wood.feet[i]; f.X = lerp(f.X, this.ex + cos(a) * x + sin(a) * on, w); f.Z = lerp(f.Z, this.ez - sin(a) * x + cos(a) * on, w); f.A += atan2(sin(a + s * .20 - f.A), cos(a + s * .20 - f.A)) * w; }
  /** one number after another one, with a speed of its own (half: seconds) */
  follow(k, v, to, half, dt) { const w = 1.678 / half, e = Math.exp(-w * dt), d = this[k] - to, j = this[v] + w * d; this[k] = to + (d + j * dt) * e; this[v] = (this[v] - j * w * dt) * e; }
  /** the same after something that moves at `speed`: no lag behind it, and still no jolt when it starts or stops at once */
  track(k, v, to, speed, half, dt) { const w = 1.678 / half, e = Math.exp(-w * dt), d = this[k] - to + speed * dt, u = this[v] - speed, j = u + w * d; this[k] = to + (d + j * dt) * e; this[v] = speed + (u - j * w * dt) * e; }
  /** height of the ground at a place, in this space: the game's own height under the body, and the shape of the sand around it */
  at(x, z, S) { const o = this.o, most = this.bus ? .5 : .3; return S.y - o.y + clamp(this.sand(o.x + o.fz * x + o.fx * z, o.z - o.fx * x + o.fz * z) - this.sand(S.x, S.z), -most, most); }
  feet(p, low) { low[2] = this.y; super.feet(p, low); }
  /** everything above the feet: walking, turning, down. carry: the right arm has something under it. clock: for the small life. busy 0..1: the hands have something better to do (treats.js). q: seconds of quiet life so far */
  pose(p, clock, log, carry = 1, busy = 0, q = this.sat) {
    copy(p, BASE.walk); const down = this.down, w = ss(.26, 1.16, down); p.floor = 1; this.stride(p, carry); const turn = clamp(this.spin / 3, -1, 1); p.chest[0] += 16 * turn + .20 * this.turn * (1 - w); p.gaze[0] += 30 * turn; p.pelvis[2] -= 4 * turn * this.w;
    super.feet(p, null); this.fit(p, this.x, this.y, this.z, this.yaw);
    if (w > 0) { seated(this.S, max(0, q), clock, log.seat + woodOf(log).seat, log.back * (1 - busy), 0, busy, log.gaze); blend(p, p, this.S, w); const dip = sin(w * PI); p.pelvis[1] += 24 * dip; p.chest[1] += 12 * dip; p.gaze[1] -= 16 * dip * (1 - w); } return p;
  }
}
const bump = (t, ...k) => { let s = 0; for (let i = 0; i < k.length; i += 4) s += bell(t, k[i], k[i + 1], k[i + 2], k[i + 3]); return s; };
/** what somebody does on a log for a minute, and then again: leaning back on both hands, a finger in the sand, a look along the beach, a deep breath */
export const LEAN = q => bell(q % 62, 9.6, 11, 23, 24.4) + bell(q % 62, 47, 48.4, 58, 59.4), SAND = q => bell(q % 62, 30.5, 31.9, 38, 39.4);
/** sitting. The feet are where the root is, the wood is .42 m behind them. q: since sitting down, H: height of the seat, turned 0..1: looking back over the left shoulder, busy 0..1: no leaning back, no drawing in the sand.
 *  g: the player turns the head (game/gaze.js): k 0..1 how much, head and nod in degrees to the left and up, trunk -1..1 how far the shoulders come along. Whoever has something in the hands turns only the head, and less */
export function seated(p, q, clock, H, turned = 0, who = 0, busy = 0, g = null) {
  copy(p, BASE.walk); p.floor = 1; const own = g?.k ?? 0, head = own ? lerp(g.head, clamp(g.head, -46, 46), busy) : 0, eyes = lerp(122 * ss(0, .62, turned), head, own), look = lerp(ss(.18, 1, turned), own ? g.trunk * (1 - busy) : 0, own), away = abs(look), L = max(0, look), M = max(0, -look); turned = max(turned * (1 - own), away);
  const T = q % 62, idle = 1 - busy, sand = SAND(q) * (1 - turned) * idle, back = LEAN(q) * (1 - turned * .7) * idle, far = (bell(T, 14, 15, 18, 19.2) - bell(T, 26, 27, 29, 30) + bell(T, 41, 42, 45, 46)) * idle * (1 - own), rock = sin(clock * .43 + who), breath = sin(clock * 1.35 + who * 2), sigh = bell(T, 5.2, 6.4, 6.6, 8) + bell(T, 50, 51.4, 51.6, 53);
  p.hip[0] = .01 + .012 * rock; p.hip[1] = H + .088 - .01 * sand; p.hip[2] = -.455 + .03 * sand; p.pelvis[0] = 90 + 16 * look; p.pelvis[1] = lerp(8, -13, back) + 21 * sand; p.pelvis[2] = 2 * rock - 4 * look; p.chest[0] = 3 * rock + 36 * look + 10 * far - 12 * sand; p.chest[1] = lerp(lerp(31, 8, back), 46, sand) + 1.5 * breath - 9 * sigh - 12 * away; p.chest[2] = 2 * rock - 5 * look; p.breath[0] = .006 * breath + .013 * sigh;
  p.gaze[0] = 90 + 5 * sin(clock * .31 + who) * (1 - .7 * own) + eyes + 40 * far * (1 - turned); p.gaze[1] = lerp(-1, 4, back) + 2 * sin(clock * .23 + 1) + 5 * sigh - 44 * sand + 5 * abs(eyes) / 122 + (own ? g.nod * own * (1 - .4 * busy) : 0); p.gaze[2] = 3 * sin(clock * .17);
  // elbows on the knees and the hands between them; or leaning back on both hands, or on the one behind the shoulder that turns back; or drawing in the sand
  const a = p.h0, b = p.h1, prop = max(back, L * .8), side = max(back, M * .8), draw = clock * 2.3, high = .8 * max(0, H - .5); a[0] = lerp(lerp(.060, .30, prop), .05, M); a[1] = lerp(-.327 - high, -.425, prop) + .02 * sigh; a[2] = lerp(.33, -.12, prop) + .02 * M; b[0] = lerp(lerp(-.045, -.29, side), -.05, L) + (.045 * sin(draw) - .03) * sand; b[1] = lerp(-.417 - high, -.43, side) + .02 * sigh - .15 * sand; b[2] = lerp(.33, -.08, side) + .02 * L + (.03 + .035 * sin(draw * .63 + 1)) * sand; p.elbow[0] = lerp(.18, -.1, prop); p.elbow[1] = lerp(.10, -.1, side); p.curl[0] = lerp(.62, .12, prop) + .10 * rock; p.curl[1] = lerp(lerp(.5, .1, side), .9, sand);
  p.knee[0] = .12 + .05 * rock; p.knee[1] = .07 - .04 * rock; return p;
}
/** the feet while sitting: one is drawn back when leaning, one pushes a little sand, a heel taps the time of a song. p.at stays where it stands apart from that */
export const shuffle = (p, q, clock, yaw = 0, busy = 0) => { if (q < 0) return; const T = q % 62, back = LEAN(q) * (1 - busy), push = bell(T, 26.5, 27.2, 28, 28.8) * (1 - busy), tap = bell(T, 41, 41.6, 46, 46.6) * max(0, sin(clock * 9.2)) * (1 - busy), s = sin(yaw), c = cos(yaw), out = .15 * back, slide = .07 * push; p.at0[0] += s * out; p.at0[2] += c * out; p.at0[1] += .05 * sin(min(1, back) * PI); p.f0[4] -= 16 * back; p.at1[0] -= s * slide; p.at1[2] -= c * slide; p.f1[4] += 12 * push - 8 * tap; p.f1[3] -= 8 * push; };
/** one place turning into another: what a hand carries. a, b: matrices, up: a little arc */
export const between = (a, b, w, up = 0) => { const p = v3(0, 0, 0).setFromMatrixPosition(a), r = v3(0, 0, 0).setFromMatrixPosition(b), q = q4().slerpQuaternions(qof(a), qof(b), w); p.lerp(r, w); p.y += up * sin(w * PI); return m4().compose(p, q, ONE); };
