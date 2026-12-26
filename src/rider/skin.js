// SKIN: a body or a ride is a list of corners that never changes, and a short list of numbers that changes every picture: a matrix for each stiff part, a ring for each slice of an arm, a leg, the trunk.
// From these the graphics chip works out all corners and normals (one small compute shader), so script only writes about 50 KB. In Node, for the checks, and until the chip is ready, plain JS takes the same steps.
//   a corner is stiff (moves with a matrix, or between two), or sits on a ring of a live tube, or is given (the hem that rests on the thighs, worked out in kit.js)
import {StorageBufferAttribute} from 'three/webgpu';
import {picture} from '../shared/picture.js';
import {GL, LIGHT} from '../shared/device.js';
const PLAIN = GL && LIGHT, ROUNDS = PLAIN ? 2 : 4;   // an older computer without WebGPU works all of this out in plain script: with half the rounds, and for every second picture. The rider as a whole still moves in every one
const {sin, abs, min, max, sqrt, exp} = Math;
/* a ring, 24 numbers: center 3, half width | axis across 3, half depth in front | axis to the front 3, half depth behind | folds: phase, share across, share to the front, pouch of the hood | their depth: everywhere, in front, behind, behind squared | hem in front, hem behind, how deep the seam in the middle of the back lies, how square the ring is
   shapes a limb melts into: 2 bodies of 16 (middle 3, offset | three axes), 4 limbs of 8 (from 3, radius | to 3, radius), then where the profiles of chest and hips start and their scale, then the lower body: one half of the seat (across, up, ahead, radius), how it is melted (between the halves, with the hips, with the thighs), where the hips begin to close and how deep they reach below that; then the two profiles: 65 rows of half width, front, back, squareness each
   The lower body is one solid (solid): hips, the two halves of the seat and both thighs in one. Trousers and rubber lie on it with all their corners around the hips, whichever tube they belong to, so there is no line where one piece ends */
export const RING = 24, SHAPES = 80, PROFILE = 65 * 4 * 2;
export class Skin {
  /** V: 12 numbers per corner.  stiff: place 3, 0 | normal 3, matrix | second matrix, share, -, -     ring: cos, sin, ring, 1 | shape, second shape, reach, how much of it lies on the solid of the lower body | the four neighbors     given: number, -, -, 2 | as ring */
  constructor(V, rings, parts, given, profile) {
    this.V = V; const n = this.n = V.length / 12; this.oM = rings * RING; this.oG = this.oM + parts * 12; this.oW = this.oG + given * 4; this.oP = this.oW + SHAPES; this.F = new Float32Array(this.oP + PROFILE); if (profile) this.F.set(profile, this.oP);
    this.attributes = {position: new StorageBufferAttribute(new Float32Array(n * 4), 4), normal: new StorageBufferAttribute(new Float32Array(n * 4), 4), crease: new StorageBufferAttribute(new Float32Array(n), 1)};
    this.P = this.attributes.position.array; this.N = this.attributes.normal.array; this.C = this.attributes.crease.array; this.O = new Float32Array(n * 4); this.live = false; this.first = n; this.last = 0; for (let i = 0; i < n; i++) if (V[i * 12 + 3] > .5) { this.live = true; this.first = min(this.first, i); this.last = i + 1; }
    this.groups = Math.ceil(n / 64); this.bind = null;
  }
  // ---- plain JS
  expand() {
    const {V, F, P, N, C, n, oM, oG} = this;
    for (let i = 0, k = 0, q = 0; i < n; i++, k += 12, q += 4) {
      const kind = V[k + 3]; P[q + 3] = 1;
      if (kind < .5) {
        const x = V[k], y = V[k + 1], z = V[k + 2], a = V[k + 4], b = V[k + 5], c = V[k + 6], A = oM + V[k + 7] * 12, w = V[k + 9], B = oM + V[k + 8] * 12;
        for (let j = 0; j < 3; j++) { const r = A + j * 4; let m0 = F[r], m1 = F[r + 1], m2 = F[r + 2], m3 = F[r + 3]; if (w > 0) { const s = B + j * 4; m0 += (F[s] - m0) * w; m1 += (F[s + 1] - m1) * w; m2 += (F[s + 2] - m2) * w; m3 += (F[s + 3] - m3) * w; } P[q + j] = m0 * x + m1 * y + m2 * z + m3; N[q + j] = m0 * a + m1 * b + m2 * c; }
        const l = 1 / (sqrt(N[q] * N[q] + N[q + 1] * N[q + 1] + N[q + 2] * N[q + 2]) || 1); N[q] *= l; N[q + 1] *= l; N[q + 2] *= l;
      } else if (kind < 1.5) { this.corner(V[k + 2] * RING, V, k, P, q); C[i] = P[q + 3]; P[q + 3] = 1; }
      else { const g = oG + V[k] * 4; P[q] = F[g]; P[q + 1] = F[g + 1]; P[q + 2] = F[g + 2]; C[i] = F[g + 3]; }
    }
    if (this.live) { this.slopes(false); this.weld(); this.slopes(true); }
  }
  /** the place on a ring (r: where it starts in F) at the angle whose cosine and sine stand in A at i, written to P at q, and behind it how dark the valley is. (No plain numbers in or out: each one that crosses a function costs a little box) */
  corner(r, A, i, P, q) {
    const F = this.F, c = A[i], s = A[i + 1], a0 = F[r + 16], a1 = F[r + 17], a2 = F[r + 18], a3 = F[r + 19]; let e = 0;
    if (a0 !== 0 || a1 !== 0 || a2 !== 0 || a3 !== 0) { const t = F[r + 12], x = c * F[r + 13], y = s * F[r + 14], v = sin(t + x * 2.3 + y * 1.2), u = min(0, s); e = (sqrt(v * v + .05) - .7) * (.5 + .5 * sin(t * .31 + x * 1.9 - y * 2.6)) * (a0 + a1 * max(0, s) + a2 * max(0, -s) + a3 * u * u); }
    e += s > 0 ? F[r + 20] * s : F[r + 21]; if (F[r + 15] !== 0) { const g = (s - .95) / .28; e -= F[r + 15] * exp(-g * g) * (1 - max(0, c) * .6); }
    const dark = e; if (F[r + 22] !== 0 && s < 0) { const g = c / .24; e -= F[r + 22] * exp(-g * g) * s * s; } const square = 1 + F[r + 23] * 4 * c * c * s * s;
    const a = c * (F[r + 3] + e) * square, b = s * ((s > 0 ? F[r + 7] : F[r + 11]) + e) * square; P[q] = F[r] + F[r + 4] * a + F[r + 8] * b; P[q + 1] = F[r + 1] + F[r + 5] * a + F[r + 9] * b; P[q + 2] = F[r + 2] + F[r + 6] * a + F[r + 10] * b; P[q + 3] = min(1, max(0, -dark * 55));
  }
  slopes(final) {
    const {V, P, N, O} = this;
    for (let i = this.first, k = i * 12, q = i * 4; i < this.last; i++, k += 12, q += 4) {
      if (V[k + 3] < .5) continue; const a = V[k + 8] * 4, b = V[k + 9] * 4, c = V[k + 10] * 4, d = V[k + 11] * 4, tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2], x = P[d] - P[c], y = P[d + 1] - P[c + 1], z = P[d + 2] - P[c + 2];
      let nx = y * tz - z * ty, ny = z * tx - x * tz, nz = x * ty - y * tx, l = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
      const w = final ? O[q + 3] : 0; if (w > 0) { nx += (O[q] - nx) * w; ny += (O[q + 1] - ny) * w; nz += (O[q + 2] - nz) * w; l = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l; } N[q] = nx; N[q + 1] = ny; N[q + 2] = nz;
    }
  }
  /** smooth union of two skins: near their crossing both swell equally and share a normal, so a limb grows out of the body without a crease */
  weld() {
    const {V, P, N, O} = this;
    for (let i = this.first, k = i * 12, q = i * 4; i < this.last; i++, k += 12, q += 4) {
      O[q + 3] = 0; if (V[k + 3] < .5) continue; const K = V[k + 6], one = V[k + 7];
      if (one > 0) {   // onto the solid. What lies deep inside stays there: nobody sees it
        const d = this.solid(P[q], P[q + 1], P[q + 2]), w = one * min(1, max(0, (d + .056) / .020)); if (w <= 0) continue; let x = P[q], y = P[q + 1], z = P[q + 2]; const h = .003;
        for (let j = 0; j < ROUNDS; j++) { const a = this.solid(x + h, y - h, z - h), b = this.solid(x - h, y - h, z + h), c = this.solid(x - h, y + h, z - h), e = this.solid(x + h, y + h, z + h); X[0] = a - b - c + e; X[1] = c + e - a - b; X[2] = b + e - a - c; const l = 1 / (sqrt(X[0] * X[0] + X[1] * X[1] + X[2] * X[2]) || 1); X[0] *= l; X[1] *= l; X[2] *= l; if (j < ROUNDS - 1) { const u = min(.03, max(-.03, (a + b + c + e) / 4 + K)); x -= X[0] * u; y -= X[1] * u; z -= X[2] * u; } }
        P[q] += (x - P[q]) * w; P[q + 1] += (y - P[q + 1]) * w; P[q + 2] += (z - P[q + 2]) * w; O[q] = X[0]; O[q + 1] = X[1]; O[q + 2] = X[2]; O[q + 3] = w; continue; }
      for (let j = 4; j < 6; j++) { const shape = V[k + j]; if (shape < .5) continue; const h = 1 - abs(shape < 2.5 ? this.nearBody(shape - 1, P, q) : this.nearLimb(shape - 3, P, q)) / K; if (h > 0 && h / 2 >= O[q + 3]) { const s = h * h * K / 4; P[q] += N[q] * s; P[q + 1] += N[q + 1] * s; P[q + 2] += N[q + 2] * s; O[q] = X[0]; O[q + 1] = X[1]; O[q + 2] = X[2]; O[q + 3] = h / 2; } }
    }
  }
  /** how far a place is outside of hips, seat and thighs (below zero: inside) */
  solid(px, py, pz) { D[1] = px; D[2] = py; D[3] = pz; this.deep(); return D[0]; }
  /** the work of solid(), place and answer in D: a number handed over becomes an object, and this runs some thousand times a picture */
  deep() {
    const px = D[1], py = D[2], pz = D[3], F = this.F, o = this.oW + 16, g = this.oW + 68, x = px - F[o], y = py - F[o + 1], z = pz - F[o + 2], u = F[o + 4] * x + F[o + 5] * y + F[o + 6] * z, s = F[o + 8] * x + F[o + 9] * y + F[o + 10] * z, w = F[o + 12] * x + F[o + 13] * y + F[o + 14] * z, s0 = F[g + 7], low = max(0, s0 - s), t = max(s, s0);
    const h = this.oW + 66, f = min(1, max(0, (t - F[h]) * F[h + 1])) * 64, j = min(63, f | 0), m = f - j, k0 = this.oP + 260 + j * 4, k1 = k0 + (w > 0 ? 1 : 2), k3 = k0 + 3, a = u / (F[k0] + (F[k0 + 4] - F[k0]) * m), b = w / (F[k1] + (F[k1 + 4] - F[k1]) * m), c = low / F[g + 8], e2 = a * a + b * b + c * c || 1e-9, e = sqrt(e2) / (1 + (F[k3] + (F[k3 + 4] - F[k3]) * m) * 4 * a * a * b * b / (e2 * e2)), l = sqrt(u * u + w * w + low * low), v = s - F[g + 1], r = w - F[g + 2], u1 = u - F[g], u2 = u + F[g], k = v * v + r * r;
    let d = fuse(l - l / e, fuse(sqrt(u1 * u1 + k), sqrt(u2 * u2 + k), F[g + 4]) - F[g + 3], F[g + 5]); for (let i = 2; i < 4; i++) d = fuse(d, this.stick(i, px, py, pz), F[g + 6]); D[0] = d;
  }
  /** a given corner (k: where it starts in F) comes out until it is u meters outside of the solid */
  outside(k, u) {
    const F = this.F; for (let j = 0; j < 2; j++) { let x = F[k], y = F[k + 1], z = F[k + 2]; const d = u - this.solid(x, y, z); if (d < 2e-4) return; const h = .003, a = this.solid(x + h, y - h, z - h), b = this.solid(x - h, y - h, z + h), c = this.solid(x - h, y + h, z - h), e = this.solid(x + h, y + h, z + h); x = a - b - c + e; y = c + e - a - b; z = b + e - a - c; const l = min(.03, d) / (sqrt(x * x + y * y + z * z) || 1); F[k] += x * l; F[k + 1] += y * l; F[k + 2] += z * l; }
  }
  stick(i, x, y, z) { const F = this.F, o = this.oW + 32 + i * 8, dx = F[o + 4] - F[o], dy = F[o + 5] - F[o + 1], dz = F[o + 6] - F[o + 2]; x -= F[o]; y -= F[o + 1]; z -= F[o + 2]; const t = min(1, max(0, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz))), a = x - dx * t, b = y - dy * t, c = z - dz * t; return sqrt(a * a + b * b + c * c) - (F[o + 3] + (F[o + 7] - F[o + 3]) * t); }
  nearLimb(i, P, q) {
    const F = this.F, o = this.oW + 32 + i * 8, x = P[q] - F[o], y = P[q + 1] - F[o + 1], z = P[q + 2] - F[o + 2], dx = F[o + 4] - F[o], dy = F[o + 5] - F[o + 1], dz = F[o + 6] - F[o + 2], t = min(1, max(0, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz))), a = x - dx * t, b = y - dy * t, c = z - dz * t, l = sqrt(a * a + b * b + c * c) || 1;
    X[0] = a / l; X[1] = b / l; X[2] = c / l; return l - (F[o + 3] + (F[o + 7] - F[o + 3]) * t);
  }
  wide(i, s, c) { const F = this.F, g = this.oW + 64 + i * 2, f = min(1, max(0, (s - F[g]) * F[g + 1])) * 64, j = min(63, f | 0), k = this.oP + i * 260 + j * 4 + c; return F[k] + (F[k + 4] - F[k]) * (f - j); }
  nearBody(i, P, q) {
    const F = this.F, o = this.oW + i * 16, x = P[q] - F[o], y = P[q + 1] - F[o + 1], z = P[q + 2] - F[o + 2], u = F[o + 4] * x + F[o + 5] * y + F[o + 6] * z, s = F[o + 8] * x + F[o + 9] * y + F[o + 10] * z + F[o + 3], w = F[o + 12] * x + F[o + 13] * y + F[o + 14] * z;
    const a = this.wide(i, s, 0), b = this.wide(i, s, w > 0 ? 1 : 2), p = u * u / a / a, q2 = w * w / b / b, e = (sqrt(p + q2) || 1) / (1 + this.wide(i, s, 3) * 4 * p * q2 / ((p + q2) * (p + q2) || 1)), l = sqrt(u * u + w * w), sl = (this.wide(i, s + .015, 0) - this.wide(i, s - .015, 0)) / .03; let nx = u / a / a, nz = w / b / b, k = 1 / (sqrt(nx * nx + nz * nz) || 1); const f = sqrt(1 + sl * sl); nx *= k / f; nz *= k / f; const ny = -sl / f;
    X[0] = F[o + 4] * nx + F[o + 8] * ny + F[o + 12] * nz; X[1] = F[o + 5] * nx + F[o + 9] * ny + F[o + 13] * nz; X[2] = F[o + 6] * nx + F[o + 10] * ny + F[o + 14] * nz; return (l - l / e) / f;
  }
}
const X = [0, 0, 0], D = new Float64Array(4), fuse = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };

// ---- the same on the chip
const CODE = /* wgsl */`
struct Sizes { n: u32, m: u32, g: u32, w: u32, p: u32, a: u32, b: u32, c: u32 }
@group(0) @binding(0) var<storage, read> V: array<vec4f>;
@group(0) @binding(1) var<storage, read> F: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> P: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> N: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> C: array<f32>;
@group(0) @binding(5) var<storage, read_write> O: array<vec4f>;
@group(0) @binding(6) var<uniform> S: Sizes;
@compute @workgroup_size(64) fn place(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= S.n) { return; } let v = V[i * 3]; let u = V[i * 3 + 1]; let w = V[i * 3 + 2];
  if (v.w < .5) {
    let a = S.m + u32(u.w) * 3; let b = S.m + u32(w.x) * 3; let r = mix(F[a], F[b], w.y); let s = mix(F[a + 1], F[b + 1], w.y); let t = mix(F[a + 2], F[b + 2], w.y); let p = vec4f(v.xyz, 1);
    P[i] = vec4f(dot(r, p), dot(s, p), dot(t, p), 1); N[i] = vec4f(normalize(vec3f(dot(r.xyz, u.xyz), dot(s.xyz, u.xyz), dot(t.xyz, u.xyz))), 0); return;
  }
  if (v.w > 1.5) { let g = F[S.g + u32(v.x)]; P[i] = vec4f(g.xyz, 1); C[i] = g.w; return; }
  let r = u32(v.z) * 6; let c = v.x; let s = v.y; let o = F[r]; let U = F[r + 1]; let W = F[r + 2]; let f = F[r + 3]; let d = F[r + 4]; let h = F[r + 5]; var e = 0.;
  if (any(d != vec4f(0))) { let x = c * f.y; let y = s * f.z; let q = sin(f.x + x * 2.3 + y * 1.2); let k = min(0., s); e = (sqrt(q * q + .05) - .7) * (.5 + .5 * sin(f.x * .31 + x * 1.9 - y * 2.6)) * (d.x + d.y * max(0., s) + d.z * max(0., -s) + d.w * k * k); }
  e += select(h.y, h.x * s, s > 0.); if (f.w != 0.) { let g = (s - .95) / .28; e -= f.w * exp(-g * g) * (1. - max(0., c) * .6); }
  let dark = e; if (h.z != 0. && s < 0.) { let g = c / .24; e -= h.z * exp(-g * g) * s * s; } let sq = 1. + h.w * 4. * c * c * s * s;
  P[i] = vec4f(o.xyz + U.xyz * (c * (o.w + e) * sq) + W.xyz * (s * (select(W.w, U.w, s > 0.) + e) * sq), 1); C[i] = clamp(-dark * 55., 0., 1.);
}
fn slope(i: u32) -> vec3f { let k = vec4u(V[i * 3 + 2]); let n = cross(P[k.w].xyz - P[k.z].xyz, P[k.y].xyz - P[k.x].xyz); return n / max(length(n), 1e-12); }
@compute @workgroup_size(64) fn slopes(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= S.n || V[i * 3].w < .5) { return; } N[i] = vec4f(slope(i), 0); }
@compute @workgroup_size(64) fn again(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= S.n || V[i * 3].w < .5) { return; } let o = O[i]; N[i] = vec4f(normalize(mix(slope(i), o.xyz, o.w)), 0); }
fn wide(b: u32, s: f32) -> vec4f { let v = F[S.w + 16]; let q = select(v.xy, v.zw, b == 1u); let f = clamp((s - q.x) * q.y, 0., 1.) * 64.; let j = min(63u, u32(f)); let k = S.p + b * 65u + j; return mix(F[k], F[k + 1u], f - f32(j)); }
fn nearLimb(i: u32, p: vec3f) -> vec4f { let a = F[S.w + 8 + i * 2]; let b = F[S.w + 9 + i * 2]; let v = p - a.xyz; let d = b.xyz - a.xyz; let t = clamp(dot(v, d) / dot(d, d), 0., 1.); let q = v - d * t; let l = max(length(q), 1e-9); return vec4f(q / l, l - mix(a.w, b.w, t)); }
fn nearBody(i: u32, p: vec3f) -> vec4f {
  let o = F[S.w + i * 4]; let X = F[S.w + i * 4 + 1].xyz; let Y = F[S.w + i * 4 + 2].xyz; let Z = F[S.w + i * 4 + 3].xyz; let v = p - o.xyz; let u = dot(X, v); let s = dot(Y, v) + o.w; let w = dot(Z, v);
  let r = wide(i, s); let a = r.x; let b = select(r.z, r.y, w > 0.); let c = vec2f(u / a, w / b); let c2 = c * c / max(dot(c, c), 1e-9); let e = max(length(c), 1e-9) / (1. + r.w * 4. * c2.x * c2.y); let l = length(vec2f(u, w)); let sl = (wide(i, s + .015).x - wide(i, s - .015).x) / .03; let f = sqrt(1. + sl * sl); let n = vec2f(u / a / a, w / b / b); let m = n / max(length(n), 1e-9) / f;
  return vec4f(X * m.x - Y * (sl / f) + Z * m.y, (l - l / e) / f);
}
fn fuse(a: f32, b: f32, k: f32) -> f32 { let h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
fn stick(i: u32, p: vec3f) -> f32 { let a = F[S.w + 8 + i * 2]; let b = F[S.w + 9 + i * 2]; let v = p - a.xyz; let d = b.xyz - a.xyz; let t = clamp(dot(v, d) / dot(d, d), 0., 1.); return length(v - d * t) - mix(a.w, b.w, t); }
fn solid(p: vec3f) -> f32 {
  let v = p - F[S.w + 4].xyz; let q = vec3f(dot(F[S.w + 5].xyz, v), dot(F[S.w + 6].xyz, v), dot(F[S.w + 7].xyz, v)); let G = F[S.w + 17]; let H = F[S.w + 18]; let deep = F[S.w + 16 + 3].x;
  let low = max(0., H.w - q.y); let r = wide(1u, max(q.y, H.w)); let c = vec3f(q.x / r.x, q.z / select(r.z, r.y, q.z > 0.), low / deep); let e2 = max(dot(c, c), 1e-9); let e = sqrt(e2) / (1. + r.w * 4. * c.x * c.x * c.y * c.y / (e2 * e2)); let l = length(vec3f(q.x, q.z, low));
  let n = q - vec3f(0., G.y, G.z); var d = fuse(l - l / e, fuse(length(n - vec3f(G.x, 0., 0.)), length(n + vec3f(G.x, 0., 0.)), H.x) - G.w, H.y); d = fuse(d, stick(2u, p), H.z); return fuse(d, stick(3u, p), H.z);
}
@compute @workgroup_size(64) fn weld(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= S.n || V[i * 3].w < .5) { return; } let u = V[i * 3 + 1]; var o = vec4f(0);
  if (u.w > 0.) {
    // Seventeen steps in one loop, whose number comes from outside: so the long function stands here once and not seventeen times, and Safari translates this in a moment instead of ten seconds. Step 0: how deep the corner lies; then four rounds of four feelers
    var tap = array<vec3f, 4>(vec3f(1, -1, -1), vec3f(-1, -1, 1), vec3f(-1, 1, -1), vec3f(1, 1, 1)); var p = P[i].xyz; var w = 0.; var g = vec3f(0); var f = vec4f(0);
    for (var j = 0u; j < S.a; j++) {
      let k = (j + 3u) & 3u; let d = solid(p + select(tap[k] * .003, vec3f(0), j == 0u)); if (j == 0u) { w = u.w * clamp((d + .056) / .020, 0., 1.); if (w <= 0.) { break; } continue; }
      f[k] = d; if (k == 3u) { g = vec3f(f.x - f.y - f.z + f.w, f.z + f.w - f.x - f.y, f.y + f.w - f.x - f.z); g /= max(length(g), 1e-9); if (j + 1u < S.a) { p -= g * clamp((f.x + f.y + f.z + f.w) / 4. + u.z, -.03, .03); } } }
    if (w > 0.) { o = vec4f(g, w); P[i] = vec4f(mix(P[i].xyz, p, w), 1); }
  } else if (u.x > .5) { var p = P[i].xyz; let n = N[i].xyz;
    for (var j = 0u; j < S.b; j++) { let s = u32(u[j]); if (s == 0) { continue; } var d: vec4f; if (s < 3) { d = nearBody(s - 1, p); } else { d = nearLimb(s - 3, p); } let h = 1. - abs(d.w) / u.z; if (h > 0. && h / 2. >= o.w) { p += n * (h * h * u.z / 4.); o = vec4f(d.xyz, h / 2.); } }
    P[i] = vec4f(p, 1); } O[i] = o;
}`;
const chip = {device: null, layout: null, pipes: null}, sent = [null];
/** waits for the renderer of the game; the shader is translated in the background, and if that ever fails plain JS goes on */
function ready() {
  const b = picture.renderer?.backend, d = b?.device; if (!d) return null; if (chip.device === d) return b; chip.device = d; chip.pipes = null;
  const read = {type: 'read-only-storage'}, write = {type: 'storage'}; chip.layout = d.createBindGroupLayout({entries: [read, read, write, write, write, write, {type: 'uniform'}].map((buffer, binding) => ({binding, visibility: 4, buffer}))});
  const module = d.createShaderModule({code: CODE}), layout = d.createPipelineLayout({bindGroupLayouts: [chip.layout]}); Promise.all(['place', 'slopes', 'weld', 'again'].map(entryPoint => d.createComputePipelineAsync({layout, compute: {module, entryPoint}}))).then(p => { chip.pipes = p; }, e => console.warn('rider: skin stays in script', e.message)); return b;
}
function bind(k, b) {
  const d = chip.device, A = Object.values(k.attributes), make = (data, usage) => { const g = d.createBuffer({size: data.byteLength, usage: usage | 8}); d.queue.writeBuffer(g, 0, data); return g; }; for (const a of A) b.createStorageAttribute(a);
  const [P, N, C] = k.out = A.map(a => b.get(a).buffer); k.numbers = make(k.F, 128); const list = [make(k.V, 128), k.numbers, P, N, C, make(k.O, 128), make(Uint32Array.of(k.n, k.oM / 4, k.oG / 4, k.oW / 4, k.oP / 4, 17, 2, 0), 64)];
  k.bind = d.createBindGroup({layout: chip.layout, entries: list.map((buffer, binding) => ({binding, resource: {buffer}}))});
}
/** once per picture, when all numbers are in: works out every corner of up to two skins */
export function dress(a, b = null) {
  const back = ready(); if (!back) { if (PLAIN) { a.turn = (a.turn ?? 0) + 1; if (a.turn > 3 && a.turn % 2) return; } a.expand(); b?.expand(); if (picture.renderer) for (const k of [a, b]) if (k) for (const n in k.attributes) k.attributes[n].needsUpdate = true; return; }
  if (!a.bind) bind(a, back); if (b && !b.bind) bind(b, back); const q = chip.device.queue, p = chip.pipes;
  if (!p || dress.plain) { for (const k of [a, b]) if (k) { k.expand(); q.writeBuffer(k.out[0], 0, k.P); q.writeBuffer(k.out[1], 0, k.N); q.writeBuffer(k.out[2], 0, k.C); } return; }
  q.writeBuffer(a.numbers, 0, a.F); if (b) q.writeBuffer(b.numbers, 0, b.F); const e = chip.device.createCommandEncoder(), c = e.beginComputePass(); run(c, p, a); if (b) run(c, p, b); c.end(); sent[0] = e.finish(); q.submit(sent); sent[0] = null;
}
dress.chip = chip;
function run(c, p, k) { c.setBindGroup(0, k.bind); for (let i = 0; i < (k.live ? 4 : 1); i++) { c.setPipeline(p[i]); c.dispatchWorkgroups(k.groups); } }
