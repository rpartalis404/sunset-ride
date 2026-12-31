// THE CAMERA AT SEA: a friend swimming along. Every part of the ride has its own calm view; between two of them the camera glides, always around the rider and never through the wave.
//   const cam = new SeaCamera(camera)      cam.update(dt, S, M, c)      the same call as game/camera.js
// On the wave it hangs in the wave's own frame (reference/wave.html, chaseCamera): the rider goes up and down the face, the camera does not.
import {lerp, ss, clampTo, R} from '../shared/frame.js';
import {X3, S3, SEA, LINES, PERIOD, toWorld, level, now, ease, ahead, NK, NU, TABLE, rowOf, squeeze} from './shape.js';
// how far the lip or the white water reaches toward the beach in every row of the table, in wave heights: the camera stays in front of it
const REACH = Float32Array.from({length: NK}, (_, r) => { let m = -1; for (let j = Math.round(.25 * NU); j < .74 * NU; j++) if (TABLE[(r * NU + j) * 4 + 1] > .10) m = Math.max(m, TABLE[(r * NU + j) * 4]); return m; });
const reach = a => { const r = Math.min(NK - 1.001, Math.max(0, rowOf(squeeze(a)))), i = r | 0; return REACH[i] + (REACH[i + 1] - REACH[i]) * (r - i); };
const {sin, cos, atan2, hypot, max, min, asin, PI} = Math, near = (x, to, half, dt) => to + (x - to) * 2 ** (-dt / half), wrap = a => atan2(sin(a), cos(a)), soft = x => { x = clampTo(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const SEAWARD = 266.54 * R, UP = 4.0;
export class SeaCamera {
  constructor(camera) { this.cam = camera; this.calm = false; this.look = [0, 0]; this.snap = true; this.part = ''; this.k = 1; this.long = 1; Object.assign(this, {y: SEA, m: 6, hole: 0, up: 2.4, back: 7.4, away: 4.9, idle: 0, wan: 0}); }
  /** goes on from the view of another camera: rel = where that one stood as seen from its rider, and how it looked (the leap from the dune) */
  take(S, rel) { this.snap = false; this.part = ''; this.y = S.y; this.last = {x: S.x + rel.x, y: S.y + rel.y, z: S.z + rel.z, yaw: rel.yaw, pitch: rel.pitch, fov: rel.fov}; }
  /** a view from `turn` (the compass direction in which the camera stands as seen from the rider), `far` meters off, `high` above the water, looking `past` degrees beside the rider */
  around(S, turn, far, high, past, tilt, fov) { const x = S.x + sin(turn) * far, z = S.z - cos(turn) * far, yaw = turn + PI + past * R; return {x, y: high, z, yaw, pitch: tilt * R, fov}; }
  want(S, M, dt) {
    const t = M.pt, y = this.y; switch (M.part) {
      case 'sand': return this.around(S, SEAWARD + PI + 24 * R, 3.6, y + 1.15, -7, -3 + 1.2 * sin(M.t * .2), 52);
      case 'wade': return this.around(S, SEAWARD + PI + 16 * R, lerp(3.6, 4.4, ss(0, 4, t)), y + 1.45, -4, -4, 54);
      case 'sky': return this.around(S, SEAWARD + PI + 9 * R, lerp(5.6, 4.6, ss(0, 1.4, t)), lerp(S.y - .5, S.y + 1.5, ss(.5, 1.5, t)), -3, lerp(1.5, -9, ss(.5, 1.5, t)), 60);   // behind him and a little below: black against the sun. Then down with him to the water
      case 'out': return this.around(S, SEAWARD + PI + 14 * R, 3.6, y + lerp(1.35, .75, ss(0, 5, t)), -4, -2, 56);
      case 'dive': { const k = t / 2.6, look = (y, far) => Math.atan2(S.y + .45 - y, far) / R; if (k < .5) { const h = SEA + lerp(.95, -1.05, ss(.02, .30, k)); return this.around(S, SEAWARD + PI + 10 * R, 2.9, h, 0, lerp(-3, look(h, 2.9) + 9, ss(.04, .26, k)), 60); }   // it goes under with you and looks up at the white wave
        const h = SEA + lerp(-1.25, 1.0, ss(.64, .99, k)); return this.around(S, SEAWARD + 22 * R, 3.5, h, 9, lerp(look(h, 3.5) + 7, 1, ss(.80, 1, k)), 58); }
      case 'quiet': {                                            // first the shore with all its windows, then around to the sea and the next swell
        if (M.fell) return this.around(S, SEAWARD + PI - 40 * R, 2.6, SEA + lerp(-1.2, .9, ss(2.6, 3.9, t)), 0, lerp(12, -1, ss(2.4, 3.8, t)), 60);
        // before the third wave the view stays low beside the rider, where a seal comes up; before the fourth it rests on the city, whose windows catch the sun (src/week/sealife.js)
        const to = M.swapped ? M.n : M.next ?? M.n, seal = to === 2, city = to === 3, left = ((M.swapped ? M.rx : M.rx + LINES) - 1.2) * PERIOD / LINES - 2.6, k = soft(((seal ? 5.0 : city ? 5.2 : 8.6) - left) / (seal || city ? 4.2 : 6.4));
        if (seal) return this.around(S, lerp(SEAWARD - 10 * R, SEAWARD - PI - 26 * R, k), lerp(4.3, 3.9, k), y + lerp(.92, .85, k), lerp(11, -9, k), lerp(-1.5, -1, k), lerp(44, 54, k));
        const way = lerp(SEAWARD + 22 * R, SEAWARD + PI - 26 * R, k);
        return this.around(S, way, lerp(15, 3.9, k), y + lerp(3.4, .85, k), lerp(-6, -9, k), lerp(city ? -1.6 : -3, -1, k), lerp(28, 54, k)); }   // the city through a long lens and from a little higher, so that roofs, hills and tower stand above the dune behind the rider
      case 'in': { const k = M.free ? 1 - ss(26, 7, M.out()) : 1; return this.around(S, SEAWARD + lerp(14, 97, k) * R, lerp(4.4, 5.4, k), y + lerp(1.5, .95, k), lerp(4, -3, k), lerp(-4, -1, k), lerp(52, 57, k)); }   // from the side, in front of the white water: it rolls behind him, the beach comes nearer before him
      case 'walk': return this.around(S, SEAWARD + 14 * R, 4.2, y + 1.5, 4, lerp(-4, 2, ss(4, 14, t)), 52);
    }
    // on the wave
    const h = now.high, p = ahead(S.ws) * h, inside = M.roof > 0 || M.hollow ? 1 : 0; this.hole = near(this.hole, inside && p < 2.4 ? 1 : 0, inside ? .45 : .5, dt); this.m = near(this.m, p, .3, dt);
    const quick = ease(7, 11.5, M.v); this.wide = near(this.wide ?? 60, this.calm ? 57 : lerp(60, 70, quick), .5, dt); const o = this.hole; let b = lerp(4.5, lerp(6.1, 5.2, quick), ease(1.5, 5, this.m)); while (b > 3.3 && squeeze(ahead(S.ws - b - .5)) < -1.9) b -= .1; this.b = near(this.b ?? b, b, .4, dt); const back = lerp(this.b, 3.6, o), s = S.ws - back; let clear = 0; for (let k = -1.2; k < 1.3; k += .6) clear = max(clear, reach(ahead(s + k))); this.clear = near(this.clear ?? clear * h, clear * h, .25, dt);
    const x = lerp(max(3.1 + (h - 1.6) * .8, this.clear + 1.0), .60 * h, o), up = lerp(1.55 + (h - 1.6) * .45, .42 * h, o), q = toWorld(x, s, [0, 0]), tx = S.wx - lerp(.9, .5, o), ts = S.ws + lerp(3.4, 3.2, o), T = toWorld(tx, ts, [0, 0]), dx = T[0] - q[0], dz = T[1] - q[1], Y = SEA + up, ty = SEA + lerp(lerp(S.y - SEA + .8, 1.75, .5), S.y - SEA + .7, o);
    return {x: q[0], y: Y, z: q[1], yaw: atan2(dx, -dz), pitch: Math.atan2(ty - Y, hypot(dx, dz)), fov: lerp(this.wide, 72, o)};   // the faster the board, the wider and the closer
  }
  update(dt, S, M) {
    const s = this.snap, cam = this.cam; this.y = s ? S.y : near(this.y, S.y, M.part === 'wave' ? .35 : .22, dt); const part = M.part + (M.fell ? '!' : '');
    const w = this.want(S, M, dt); if (part !== this.part && !s) { const c = this.last; this.from = {x: c.x - S.x, y: c.y, z: c.z - S.z, at: S.y, yaw: c.yaw, pitch: c.pitch, fov: c.fov}; this.k = 0; this.long = {wave: 2.4, quiet: M.rode ? 3.6 : 2.2, 'quiet!': .5, in: 3, walk: 2.5, dive: .7, wade: 1.6, out: 1.6, sky: 1.1}[part] ?? 1.5; } this.part = part;
    if (this.calm) { w.fov = 56; if (w.roll) w.roll = 0; } if (s) this.k = 1; this.k = min(1, this.k + dt / (this.long * (this.calm ? 1.35 : 1))); const e = soft(this.k), f = this.from; let x = w.x, y = w.y, z = w.z, yaw = w.yaw, pitch = w.pitch, fov = w.fov;
    if (e < 1 && f) {                                            // glide on an arc around the rider, not straight through
      const a0 = atan2(f.x, -f.z), r0 = hypot(f.x, f.z), bx = w.x - S.x, bz = w.z - S.z, a1 = atan2(bx, -bz), r1 = hypot(bx, bz), a = a0 + wrap(a1 - a0) * e, r = lerp(r0, r1, e); x = S.x + sin(a) * r; z = S.z - cos(a) * r; y = lerp(f.y + (M.part === 'sky' ? S.y - f.at : 0), w.y, e); yaw = f.yaw + wrap(w.yaw - f.yaw) * e; pitch = lerp(f.pitch, w.pitch, e); fov = lerp(f.fov, w.fov, e); }
    // the water never runs through the camera, except on purpose
    if (M.part !== 'dive' && !M.fell && M.level) { let low = M.level(x, z) + .42; if (M.part === 'quiet' && M.mode === 'over') for (const q of [1.2, 2.4, 3.6]) low = max(low, M.level(x - X3[0] * q, z - X3[1] * q) + .42);   /* he goes over the back and the wave rolls on through the place where the camera stands: it rises before the crest is there, or one is under water for a blink */ this.over = near(this.over ?? 0, max(0, low - y), low > y ? .10 : .6, dt); y += this.over; }
    // an upright phone sees only a third as far to the sides: there the rider stays in the middle half of the picture
    if (cam.aspect < 1 && !M.fell && M.part !== 'dive') { const at = atan2(S.x - x, z - S.z), edge = Math.atan(Math.tan(fov * R / 2) * cam.aspect * lerp(.5, .34, this.sits = near(this.sits ?? 0, M.part === 'sand' ? 1 : 0, .5, dt))), off = wrap(at - yaw); yaw += off - max(-edge, min(edge, off)); }
    this.idle = M.lean || M.sink || M.air ? 0 : this.idle + dt;
    this.last = {x, y, z, yaw, pitch, fov}; yaw += this.look[0]; pitch += this.look[1]; cam.position.set(x, y, z); cam.fov = fov; cam.up.set(0, 1, 0); cam.lookAt(x + sin(yaw) * cos(pitch), y + sin(pitch), z - cos(yaw) * cos(pitch)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.snap = false; this.at = [x, y, z]; void X3; void S3; void asin; void UP;
  }
}
