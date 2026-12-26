// THINGS, shapes: anything made of four-cornered pieces with a joint per corner: a cup, a bike, a dog, a gull. Plain numbers, no three.js.
//   const s = new Solid(); s.at(x, y, z).on(J.A).paint(0x..., 'hard').tube([...]); const {first, count} = s.into(shapes)      count = how many helpings of QUADS pieces it takes
import {LOOK} from './body.js';
import {hex, lerp} from '../shared/frame.js';
export const QUADS = 96;
const {sin, cos, abs, hypot, sign, PI, min, max} = Math, TAU = PI * 2;
export class Solid {
  constructor() { this.c = []; this.m = this.b = null; this.s = {j0: 0, j1: 0, w: 0, look: LOOK.hard, c: [1, 1, 1], fold: 0, rough: .6, fuzz: .1, dark: 0}; }
  /** a color may also be a function of the place: patches on a coat */
  /** everything after this stands here, turned: yaw (left), pitch (forward), roll (right) */
  at(x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0, size = 1) { const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), f = sin(roll); this.m = [a * e + b * d * f, c * f, a * d * f - b * e, b * d * e - a * f, c * e, b * f + a * d * e, b * c, -d, a * c, x, y, z, size]; return this; }
  /** a second place around the first: a finished thing put into the world (x, y, z, compass heading) */
  world(x, y, z, th) { const a = PI - th; this.b = [cos(a), sin(a), x, y, z]; return this; }
  on(j0, j1 = j0, w = 0) { Object.assign(this.s, {j0, j1, w}); return this; }
  paint(c, look = 'hard', o = {}) { Object.assign(this.s, {c: Array.isArray(c) || typeof c === 'function' ? c : hex(c), look: LOOK[look], fold: 0, rough: .6, fuzz: .1, dark: 0}, o); return this; }
  corner(p, n, u, v, more) { const m = this.m, s = this.s, q = {x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, j0: s.j0, j1: s.j1, w: s.w, look: s.look, c: s.c, fold: s.fold, rough: s.rough, fuzz: s.fuzz, dark: s.dark, u, v}; if (more) for (const k in more) if (k !== 'u' && k !== 'v') q[k] = more[k]; let x = p[0], y = p[1], z = p[2], a = n[0], b = n[1], c = n[2]; if (m) { const k = m[12]; [x, y, z] = [m[0] * x * k + m[3] * y * k + m[6] * z * k + m[9], m[1] * x * k + m[4] * y * k + m[7] * z * k + m[10], m[2] * x * k + m[5] * y * k + m[8] * z * k + m[11]]; [a, b, c] = [m[0] * a + m[3] * b + m[6] * c, m[1] * a + m[4] * b + m[7] * c, m[2] * a + m[5] * b + m[8] * c]; } if (typeof q.c === 'function') q.c = q.c(x, y, z); if (this.b) { const [e, f, X, Y, Z] = this.b; [x, z] = [e * x + f * z, e * z - f * x]; x += X; y += Y; z += Z; [a, c] = [e * a + f * c, e * c - f * a]; } q.x = x; q.y = y; q.z = z; q.nx = a; q.ny = b; q.nz = c; return q; }
  /** a flat piece, counterclockwise seen from outside */
  quad(A, B, C, D, more = {}) { const ux = C[0] - A[0], uy = C[1] - A[1], uz = C[2] - A[2], vx = D[0] - B[0], vy = D[1] - B[1], vz = D[2] - B[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = hypot(...n) || 1; for (let k = 0; k < 3; k++) n[k] /= l; const w = hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), h = hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]); [A, B, C, D].forEach((p, i) => this.c.push(this.corner(p, n, i === 1 || i === 2 ? w : 0, i > 1 ? h : 0, more))); return this; }
  box(x0, x1, y0, y1, z0, z1, more) { const P = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0], q = (a, b, c, d) => this.quad(P(...a), P(...b), P(...c), P(...d), more); q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]); q([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]); q([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]); q([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]); q([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]); q([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]); return this; }
  /** a net of points at(i, j) -> [x, y, z, more], i along, j around; with soft normals. closed: j comes back to its start */
  net(R, S, at, closed = true, more = null) {
    const w = S + 1, P = []; for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) P.push(at(i, closed ? j % S : j, j));
    const N = []; for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) { const a = P[max(0, i - 1) * w + j], b = P[min(R - 1, i + 1) * w + j], c = P[i * w + (j ? j - 1 : closed ? S - 1 : 0)], d = P[i * w + (j < S ? j + 1 : closed ? 1 : S)], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], qx = d[0] - c[0], qy = d[1] - c[1], qz = d[2] - c[2], x = qy * tz - qz * ty, y = qz * tx - qx * tz, z = qx * ty - qy * tx, l = hypot(x, y, z); N.push(l > 1e-10 ? [x / l, y / l, z / l] : null); }
    for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) if (!N[i * w + j]) { const o = N[(i < R / 2 ? i + 1 : i - 1) * w + j]; let x = 0, y = 0, z = 0; for (let q = 0; q < S; q++) { const n = N[(i < R / 2 ? i + 1 : i - 1) * w + q]; if (n) { x += n[0]; y += n[1]; z += n[2]; } } const l = hypot(x, y, z); N[i * w + j] = l > 1e-6 ? [x / l, y / l, z / l] : o ?? [0, 1, 0]; }
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j < S; j++) for (let e = 0; e < 4; e++) { const a = e > 1 ? i + 1 : i, b = e === 1 || e === 2 ? j + 1 : j, k = a * w + b, p = P[k], own = p[3]; this.c.push(this.corner(p, N[k], own?.u ?? p[4] ?? b / S * .3, own?.v ?? p[5] ?? a * .05, own ? more ? {...more, ...own} : own : more)); }
    return this;
  }
  /** a round body along a line of rings [x, y, z, half width, half height, more], first ring to last. up: which way is up around the line. sq < 1 makes it squarer */
  tube(rings, S = 8, {up = [0, 1, 0], sq = 1, more} = {}) {
    const n = rings.length, F = rings.map((r, i) => { const a = rings[max(0, i - 1)], b = rings[min(n - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...t) || 1; t = t.map(x => x / l); let s = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]; l = hypot(...s); if (l < 1e-4) { s = [1, 0, 0]; l = 1; } s = s.map(x => x / l); const v = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]]; return [s, v]; });
    return this.net(n, S, (i, j, turn) => { const r = rings[i], f = F[i], s = f[0], v = f[1], a = j / S * TAU, c0 = cos(a), s0 = sin(a), c = sign(c0) * abs(c0) ** sq * r[3], d = sign(s0) * abs(s0) ** sq * (r[4] ?? r[3]); return [r[0] + s[0] * c + v[0] * d, r[1] + s[1] * c + v[1] * d, r[2] + s[2] * c + v[2] * d, r[5], turn / S * TAU * .05, i * .06]; }, true, more);
  }
  rod(a, b, r, q = r, S = 6) { const t = (k, e) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), e]; return this.tube([t(0, r * .02), t(0, r), t(1, q), t(1, q * .02)], S, {up: abs(b[1] - a[1]) > .9 * hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) ? [0, 0, 1] : [0, 1, 0]}); }
  ball(x, y, z, a, b = a, c = a, S = 8, R = 6, more) { return this.net(R, S, (i, j) => { const e = PI * i / (R - 1), t = j / S * TAU, r = max(.02, sin(e)); return [x + cos(t) * r * a, y + cos(e) * b, z + sin(t) * r * c]; }, true, more); }
  /** a turned thing: [height, radius] from top to bottom */
  lathe(prof, S = 8, more) { return this.net(prof.length, S, (i, j) => { const t = j / S * TAU; return [cos(t) * prof[i][1], prof[i][0], sin(t) * prof[i][1], prof[i][2]]; }, true, more); }
  /** a ring in the plane of x = 0, around (0, y, z): a tire, a rim */
  hoop(y, z, r, thick, wide, S = 16, R = 6, x = 0) { return this.net(S + 1, R, (i, j) => { const a = i / S * TAU, t = j / R * TAU, q = r + cos(t) * thick; return [x + sin(t) * wide, y + cos(a) * q, z + sin(a) * q]; }); }
  /** a finished thing, set down here (at, world) and held by one joint */
  copy(from) { for (const q of from.c) this.c.push(this.corner([q.x, q.y, q.z], [q.nx, q.ny, q.nz], q.u, q.v, {look: q.look, c: q.c, fold: q.fold, rough: q.rough, fuzz: q.fuzz, dark: q.dark})); return this; }
  into(shapes) { const first = shapes.n, one = QUADS * 4, count = Math.ceil(this.c.length / one); for (const q of this.c) shapes.put(q); const last = {...this.c[0]}; while (shapes.n < first + count * one) shapes.put(last); return {first, count, quads: this.c.length / 4}; }
}
