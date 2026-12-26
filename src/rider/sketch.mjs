// Pictures of the body without a browser: a small software renderer for Node. Rules, body and camera run as in the game, only the light is plain.
// Used by tools/strips.mjs --sketch and by tools/checks/body.mjs. Nothing here is part of the game.
import {deflateSync} from 'node:zlib';
import {writeFileSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import * as THREE from 'three/webgpu';
const {min, max, floor, ceil, sqrt, abs} = Math;

// ---- PNG
const CRC = Uint32Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const chunk = (name, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(name, 4, 'latin1'); data.copy(b, 8); let c = 0xffffffff; for (let i = 4; i < 8 + data.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); b.writeUInt32BE((c ^ 0xffffffff) >>> 0, 8 + data.length); return b; };
export function png(file, w, h, rgb) { const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2; mkdirSync(dirname(file), {recursive: true}); writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, {level: 6})), chunk('IEND', Buffer.alloc(0))])); }

// ---- letters, 5 x 7
const FONT = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44'.split(' ').map(h => [0, 2, 4, 6, 8].map(i => parseInt(h.slice(i, i + 2), 16)));
export function text(img, W, x, y, s, c = [255, 255, 255], k = 2) { for (const ch of s) { const g = FONT[ch.charCodeAt(0) - 32]; if (g) for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) if (g[i] >> j & 1) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const q = ((y + j * k + b) * W + x + i * k + a) * 3; if (q >= 0 && q < img.length - 2) { img[q] = c[0]; img[q + 1] = c[1]; img[q + 2] = c[2]; } } x += 6 * k; } }

// ---- triangles with a depth buffer
export class Raster {
  constructor(w, h, ss = 2) { this.w = w; this.h = h; this.ss = ss; this.W = w * ss; this.H = h * ss; this.c = new Float32Array(this.W * this.H * 3); this.z = new Float32Array(this.W * this.H); this.id = new Uint8Array(this.W * this.H); this.vp = new THREE.Matrix4(); this.v = new Float32Array(0); }
  begin(cam, sky) { this.cam = cam; cam.aspect = this.w / this.h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.z.fill(0); this.id.fill(0); for (let y = 0; y < this.H; y++) { const f = y / this.H, r = sky[0], g = sky[1], a = r[0] + (g[0] - r[0]) * f, b = r[1] + (g[1] - r[1]) * f, c = r[2] + (g[2] - r[2]) * f; for (let x = 0; x < this.W; x++) { const i = (y * this.W + x) * 3; this.c[i] = a; this.c[i + 1] = b; this.c[i + 2] = c; } } }
  /** pos, col: arrays with `sp`, 3 numbers per corner (world space, linear color already lit) */
  tris(pos, sp, col, idx, id = 1, flat = null, both = false) {
    const n = pos.length / sp, e = this.vp.elements, W = this.W, H = this.H; if (this.v.length < n * 3) this.v = new Float32Array(n * 3); const v = this.v, C = this.c, Z = this.z, I = this.id;
    for (let i = 0; i < n; i++) { const x = pos[i * sp], y = pos[i * sp + 1], z = pos[i * sp + 2], w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w < .05) { v[i * 3 + 2] = -1; continue; } v[i * 3] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * .5 + .5) * W; v[i * 3 + 1] = (.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * .5) * H; v[i * 3 + 2] = 1 / w; }
    for (let t = 0; t < idx.length; t += 3) {
      let a = idx[t], b = idx[t + 1], c = idx[t + 2]; const za = v[a * 3 + 2], zb = v[b * 3 + 2], zc = v[c * 3 + 2]; if (za < 0 || zb < 0 || zc < 0) continue;
      const ax = v[a * 3], ay = v[a * 3 + 1], bx = v[b * 3], by = v[b * 3 + 1], cx = v[c * 3], cy = v[c * 3 + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (area >= 0 && !both || abs(area) < 1e-9) continue;
      const x0 = max(0, floor(min(ax, bx, cx))), x1 = min(W - 1, ceil(max(ax, bx, cx))), y0 = max(0, floor(min(ay, by, cy))), y1 = min(H - 1, ceil(max(ay, by, cy))); if (x0 > x1 || y0 > y1) continue; const k = 1 / area;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + .5, py = y + .5, u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) * k, w = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) * k, q = 1 - u - w; if (u < 0 || w < 0 || q < 0) continue;
        const z = u * za + w * zb + q * zc, i = y * W + x; if (z <= Z[i]) continue; Z[i] = z; I[i] = id; const o = i * 3;
        if (flat) { C[o] = flat[0]; C[o + 1] = flat[1]; C[o + 2] = flat[2]; } else { const f = u * za / z, g = w * zb / z, h = q * zc / z; C[o] = f * col[a * 3] + g * col[b * 3] + h * col[c * 3]; C[o + 1] = f * col[a * 3 + 1] + g * col[b * 3 + 1] + h * col[c * 3 + 1]; C[o + 2] = f * col[a * 3 + 2] + g * col[b * 3 + 2] + h * col[c * 3 + 2]; }
      }
    }
  }
  /** down to 8 bits, averaged */
  out() { const {w, h, ss, W, c} = this, o = new Uint8Array(w * h * 3), k = 1 / ss / ss; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let q = 0; q < 3; q++) { let s = 0; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const l = min(1, max(0, c[((y * ss + j) * W + x * ss + i) * 3 + q])); s += l <= .0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - .055; } o[(y * w + x) * 3 + q] = s * k * 255; } return o; }
}
const v = new THREE.Vector3(), n3 = new THREE.Matrix3(), KEY = new THREE.Vector3(), eye = new THREE.Vector3();
let P = new Float32Array(0), K = new Float32Array(0);
/** one mesh of the kit, lit by a low sun from ahead and one side, a sky from above and a warm rim */
export function drawMesh(r, mesh, world, {flat = null, sun = [-.55, .42, .72], id = 1} = {}) {
  const g = mesh.geometry, p = g.attributes.position, nn = g.attributes.normal, c = g.attributes.color, d = g.attributes.color2, aux = g.attributes.aux, m = g.attributes.mat, cr = g.attributes.crease, n = p.count, sp = p.array.length / n, sn = nn.array.length / n, e = world.elements; if (P.length < n * 3) { P = new Float32Array(n * 3); K = new Float32Array(n * 3); }
  KEY.set(...sun).normalize(); eye.copy(r.cam.position); const A = p.array, N = nn.array;
  for (let i = 0; i < n; i++) {
    const x = A[i * sp], y = A[i * sp + 1], z = A[i * sp + 2], X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; if (flat) continue;
    const a = N[i * sn], b = N[i * sn + 1], q = N[i * sn + 2], nx = e[0] * a + e[4] * b + e[8] * q, ny = e[1] * a + e[5] * b + e[9] * q, nz = e[2] * a + e[6] * b + e[10] * q, l = max(0, nx * KEY.x + ny * KEY.y + nz * KEY.z), vx = eye.x - X, vy = eye.y - Y, vz = eye.z - Z, f = abs(nx * vx + ny * vy + nz * vz) / (sqrt(vx * vx + vy * vy + vz * vz) || 1), rim = (1 - min(1, f)) ** 2.6 * m.array[i * 4 + 3] * .9;
    const k = (1 - cr.array[i] * .55), two = aux.array[i * 3 + 2] > 0 && m.array[i * 4 + 2] > -.5 ? d.array : c.array, s = .34 + .26 * ny; for (let j = 0; j < 3; j++) K[i * 3 + j] = two[i * 3 + j] * k * (l * [1.5, 1.12, .8][j] + s * [.95, 1.0, 1.25][j] + rim * [1.3, .85, .6][j]);
  }
  r.tris(P.subarray(0, n * 3), 3, K, g.index.array, id, flat, mesh.material?.side === 2);
}
/** the real ground around the rider as a sheet with a line every meter, and the walls to slide on */
export function drawGround(r, course, S, {flat = null, half = 3.2, back = 7, ahead = 14} = {}) {
  const w = course.way, step = .25, nx = Math.round(half * 2 / step) + 1, nz = Math.round((back + ahead) / step) + 1, p = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx = [], pt = {}, s0 = floor((S.s - back) / step) * step;
  for (let i = 0; i < nz; i++) { const s = s0 + i * step; for (let j = 0; j < nx; j++) { const d = S.d - half + j * step; w.point(max(0, s), d, pt); const y = course.base(pt.x, pt.z, s) + course.rise(pt.x, pt.z, s), k = (i * nx + j) * 3; p[k] = pt.x; p[k + 1] = y; p[k + 2] = pt.z; const line = abs(s - Math.round(s)) < .01 && (Math.round(s) % 1 === 0) ? 1 : 0, big = Math.round(s) % 5 === 0 ? 1 : 0, t = .115 + line * (.05 + big * .07); col[k] = t * 1.05; col[k + 1] = t; col[k + 2] = t * 1.08; } }
  for (let i = 0; i < nz - 1; i++) for (let j = 0; j < nx - 1; j++) { const a = i * nx + j, b = a + 1, c = a + nx, d = c + 1; idx.push(a, b, c, b, d, c); }
  r.tris(p, 3, col, idx, 2, flat, true);
  for (const q of course.walls ?? []) { if (q.to < S.s - back || q.from > S.s + ahead) continue; const P = [], C = [], I = []; for (let s = q.from; s <= q.to; s += 1) for (const [d, up] of [[-.12, 0], [-.12, 1], [.25, 1], [.25, 0]]) { w.point(s, q.side + d, pt); P.push(pt.x, course.base(pt.x, pt.z, s) + (up ? q.high : -.05), pt.z); const t = up ? .42 : .22; C.push(t, t * .95, t * .9); } const n = P.length / 12; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } r.tris(Float32Array.from(P), 3, C, I, 3, flat, true); }
}
/** the log at the end: a plain trunk, seat {x, y, z, th} on its top, so that one sees whether somebody really sits on it */
export function drawLog(r, seat, {flat = null, half = 1.9, thick = .335} = {}) {
  const P = [], C = [], I = [], ax = Math.cos(seat.th), az = Math.sin(seat.th), fx = Math.sin(seat.th), fz = -Math.cos(seat.th), n = 14; for (let i = 0; i <= 6; i++) for (let j = 0; j < n; j++) { const u = (i / 6 - .5) * 2 * half, t = j / n * 2 * Math.PI, a = Math.cos(t) * thick, b = Math.sin(t) * thick; P.push(seat.x + ax * u + fx * a, seat.y - thick + b, seat.z + az * u + fz * a); const l = .22 + .12 * Math.sin(t); C.push(l * 1.1, l, l * .85); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } r.tris(Float32Array.from(P), 3, C, I, 3, flat, true);
}
/** many pictures on one sheet */
export function sheetOf(file, pics, w, h, cols, gap = 4, paper = 24) {
  const rows = ceil(pics.length / cols), W = cols * (w + gap) - gap, H = rows * (h + gap) - gap, o = new Uint8Array(W * H * 3).fill(paper);
  pics.forEach((q, i) => { const x = i % cols * (w + gap), y = floor(i / cols) * (h + gap); for (let j = 0; j < h; j++) o.set(q.rgb.subarray(j * w * 3, (j + 1) * w * 3), ((y + j) * W + x) * 3); if (q.label) text(o, W, x + 6, y + 6, q.label, q.ink ?? [255, 255, 255], 2); }); png(file, W, H, o);
}

/** the ground around a place, for everything that happens away from the line. ground(x, z): height */
export function drawSand(r, ground, x0, z0, {flat = null, half = 6, step = .5} = {}) {
  const n = Math.round(half / step), m = n * 2 + 1, P = new Float32Array(m * m * 3), C = new Float32Array(m * m * 3), I = [], cx = Math.round(x0 / step) * step, cz = Math.round(z0 / step) * step;
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const x = cx + (i - n) * step, z = cz + (j - n) * step, k = (i * m + j) * 3, l = .16 + .035 * (Math.round(x / step) + Math.round(z / step) & 1); P[k] = x; P[k + 1] = ground(x, z); P[k + 2] = z; C[k] = l * 1.15; C[k + 1] = l; C[k + 2] = l * .85; if (i < m - 1 && j < m - 1) { const a = i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } }
  r.tris(P, 3, C, I, 2, flat, true);
}
