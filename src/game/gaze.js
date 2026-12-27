// WHO TURNS THE VIEW AT THE LOG: the player, with the mouse, a finger or the right stick, all the way around, and the rider's head goes along.
// The story (ending.js) leads only while the rider arrives and once more for the look back. It gives way as soon as the hand moves, and leads again only when its next big moment has come and the hand has rested for a while.
//   const gaze = new Gaze()     gaze.begin(th): which way is straight ahead     gaze.move(x, y, h): pixels of the mouse; h 0..1: how far down the window the pointer stands (left out for a finger)     gaze.edge(e): -1..1, the pointer waits at the left or right edge of the window     gaze.stick(x, y, dt)
//   gaze.ask(): the story has something to show     once per picture: gaze.update(dt, at, shot, o) turns the story's shot {x, y, z, yaw, pitch, fov} into the real one     gaze.mine: the player has it     gaze.body: what the rider's head does (log.js)
// Every shot is seen as a place on a circle around the rider, so the way from one to the other leads around them, never through them.
import {ss, lerp, clampTo, R} from '../shared/frame.js';
const {sin, cos, tan, atan2, hypot, abs, min, max, round, sign, exp, PI} = Math, TAU = 2 * PI, wrap = a => atan2(sin(a), cos(a));
export const REST = 4.5;                                                         // so many seconds the hand must have rested before the story leads again
const HEAD = 124, QUICK = 300, MOUSE = [.0034, .0026], STICK = [1.9, 1.1], EDGE = 1.0, LOW = -.42, HIGH = .46;   // how far somebody who sits can look back over a shoulder, how fast at most (degrees, degrees a second); radians per pixel; radians a second; how far down and up
/** up and down follow the place of the pointer in the window, not its way, or every trip to the buttons and back would leave the view higher in the sky: at the top the sky, in the middle straight ahead, at the bottom, where the buttons are, a little down to the hands */
const tilt = h => h < .46 ? lerp(HIGH, .02, ss(-.10, .46, h) ** 1.15) : lerp(.02, -.15, ss(.46, .84, h));
/** a number that goes after another one, with a speed of its own (half: seconds) */
class After {
  constructor() { this.x = this.v = 0; } set(x) { this.x = x; this.v = 0; }
  to(goal, half, dt) { const w = 1.678 / half, e = exp(-w * dt), d = this.x - goal, j = this.v + w * d; this.x = goal + (d + j * dt) * e; this.v = (this.v - j * w * dt) * e; return this.x; }
}
export class Gaze {
  constructor() { this.place = new After(); this.way = new After(); this.head = new After(); this.trunk = new After(); this.nod = new After(); this.free = {x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 46}; this.now = {yaw: 0, pitch: 0, fov: 46}; this.body = {k: 0, head: 0, trunk: 0, nod: 0, yaw: 0}; this.begin(0); }
  begin(th, high = HIGH) { this.th = th; this.high = high; this.mine = this.asks = this.used = false; this.rest = this.hand = 99; this.shaken = this.waits = this.off = 0; this.level = null; this.yaw = this.pitch = this.ey = this.ep = this.D = this.F = this.side = this.goal = 0; for (const q of [this.place, this.way, this.head, this.trunk, this.nod]) q.set(0); this.body.k = 0; }
  /** the hand moves: radians to the right and up. A desk that trembles is no hand */
  turn(x, y, also = 0) {
    this.shaken += hypot(x, y) + also; if (!this.mine) { if (this.shaken < .03) return; this.mine = true; this.yaw = this.ey = this.now.yaw; this.pitch = this.ep = this.now.pitch; this.D = this.ey - this.told; this.F = null; this.way.set(1); }
    const lens = min(1, this.now.fov / 46); this.rest = 0; this.used = true; this.yaw += x * lens; this.pitch = clampTo(this.pitch + y * lens, LOW, this.high);
  }
  move(x, y, h) { this.hand = 0; if (h === undefined) { this.level = null; this.turn(x * MOUSE[0], -y * MOUSE[1]); return; } this.turn(x * MOUSE[0], 0, abs(y) * MOUSE[1]); if (!this.mine) return; const to = tilt(h); if (this.level === null) this.off = this.pitch - to; this.level = to; }
  stick(x, y, dt) { if (x || y) { this.hand = 0; this.level = null; this.turn(x * STICK[0] * dt, -y * STICK[1] * dt); } }
  edge(e) { this.waits = e; }
  ask() { this.asks = true; }
  /** the place that belongs to a direction: behind the rider, who stays in the left third of the picture (in an upright one a little left of its middle: slim). Over the heads of those who sit beside him, and closer while his hands have something to do */
  orbit(yaw, pitch, at, near, far, stand, slim = 0, aspect = 1.6) {
    const rel = wrap(yaw - this.th), inland = ss(60 * R, 140 * R, abs(rel)), n = max(0, -sin(rel)) * min(1, far), r = lerp(lerp(3.5, 3.3, inland), lerp(2.1, 2.3, inland), near) + .5 * n * (1 - near), lens = lerp(46, 55, near), side = lerp(lerp(lerp(.95, 1.3, inland), lerp(1.02, 1.12, inland), near), r * tan(lens * R / 2) * aspect * lerp(.36, .22, near), slim), o = this.free;
    o.yaw = yaw; o.pitch = pitch - .13 * n; o.x = at.x - sin(yaw) * r + cos(yaw) * side; o.z = at.z + cos(yaw) * r + sin(yaw) * side; o.y = at.y + lerp(.86, .66, near) + .36 * stand + .78 * n - sin(pitch) * r * (pitch > 0 ? .52 : .8); o.fov = lens; return o;
  }
  update(dt, at, shot, {near = 0, far = 0, stand = 0, slim = 0, aspect = 1.6} = {}) {
    this.rest += dt; this.hand += dt; this.shaken *= 2 ** (-dt / .25); this.told = shot.yaw; if (this.mine && this.waits && this.hand < 5) this.turn(this.waits * abs(this.waits) * EDGE * dt, 0);
    if (!this.mine) this.level = null; else if (this.level !== null) { this.off *= 2 ** (-dt / .35); this.pitch = clampTo(this.level + this.off, LOW, this.high); }
    if (this.asks && this.rest > REST) { this.asks = false; if (this.mine) { this.mine = false; if (this.place.x > .999) { this.D = wrap(this.D); this.F = wrap(this.F ?? 0); this.F += TAU * round((this.D - this.F) / TAU); } } }   // back by the shorter way
    this.place.to(this.mine ? 1 : 0, this.mine ? .15 : .80, dt); if (!this.mine) this.way.to(0, .80, dt); const w = this.place.x, k = this.way.x, now = this.now;
    if (w > 1e-4 || k > 1e-4) {
      if (this.mine) { const e = 1 - 2 ** (-dt / .045); this.ey += (this.yaw - this.ey) * e; this.ep += (this.pitch - this.ep) * e; this.D = this.ey - shot.yaw; }
      const f = this.orbit(this.ey, this.ep, at, near, far, stand, slim, aspect), a = atan2(shot.x - at.x, at.z - shot.z), r = hypot(shot.x - at.x, shot.z - at.z), d = wrap(atan2(f.x - at.x, at.z - f.z) - a), F = this.F = this.F === null ? d + TAU * round((this.D - d) / TAU) : this.F + wrap(d - this.F), b = a + F * w, q = lerp(r, hypot(f.x - at.x, f.z - at.z), w);
      shot.x = at.x + sin(b) * q; shot.z = at.z - cos(b) * q; shot.y = lerp(shot.y, f.y, w); shot.yaw += this.D * k; shot.pitch = lerp(shot.pitch, f.pitch, k); shot.fov = lerp(shot.fov, f.fov, w);
    }
    now.yaw = shot.yaw; now.pitch = shot.pitch; now.fov = shot.fov;
    // the head goes where the view goes, over the shoulder it came by; the shoulders follow when the neck is not enough
    let l = -wrap(now.yaw - this.th) / R; if (this.side && sign(l) !== this.side && abs(l) > 150) l = this.side * (360 - abs(l)); this.side = abs(l) > 20 ? sign(l) : 0; const to = clampTo(l, -HEAD, HEAD), most = QUICK * dt; this.goal = k > .02 ? this.goal + clampTo(to - this.goal, -most, most) : 0;
    const o = this.body; o.k = k; o.yaw = now.yaw; o.head = this.head.to(this.goal, .15, dt); o.trunk = this.trunk.to(sign(this.goal) * ss(34, 118, abs(this.goal)), .30, dt); o.nod = this.nod.to(clampTo(now.pitch / R, -24, 34) * .8, .18, dt); return shot;
  }
}
