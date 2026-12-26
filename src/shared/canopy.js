// LIGHT UNDER TREES, from reference/trail.html sections 6 and 7. A map of the whole west side says how much canopy stands overhead; a picture of holes in leaves, read along the lamp's own
// direction, is multiplied into the shadow: one hole is a pool on the ground, a stripe up a trunk and a beam in the air, all in line. Where no tree stands the map is 0 and nothing changes.
import * as THREE from 'three/webgpu';
import {uniform, texture, vec2, float, dot, sin, mix, clamp, smoothstep} from 'three/tsl';
import {rnd, clamp01, tU} from './base.js';
import {KEY, sunU} from './sky.js';
import {LIGHT} from './device.js';
import {once} from './lean.js';
/* ---- the map: r canopy, g dark foot of trunks, b share of eucalyptus, a still water near by. 1.5 m a point ---- */
const FINE = LIGHT ? 2 : 1;   // the light version: 3 m a point, a quarter of the memory
export const COVER = {x: -1720, z: -1722, w: 3584 / FINE, h: 1448 / FINE, m: 1.5 * FINE};   // from the ocean to Stanyan Street, from Fulton Street to Kirkham
const N = COVER.w * COVER.h, bytes = new Uint8Array(N * 4); export const coverT = new THREE.DataTexture(bytes, COVER.w, COVER.h); coverT.magFilter = coverT.minFilter = THREE.LinearFilter; coverT.needsUpdate = true;
export const mapAt = q => texture(coverT, q.sub(vec2(COVER.x, COVER.z)).div(vec2(COVER.w * COVER.m, COVER.h * COVER.m)));
const cell = (x, z) => { const i = Math.floor((x - COVER.x) / COVER.m), j = Math.floor((z - COVER.z) / COVER.m); return i < 0 || j < 0 || i >= COVER.w || j >= COVER.h ? -1 : j * COVER.w + i; };
export const coverAt = (x, z) => { const k = cell(x, z); return k < 0 ? 0 : bytes[k * 4] / 255; }, gumAt = (x, z) => { const k = cell(x, z); return k < 0 ? 0 : bytes[k * 4 + 2] / 255; }, wetAt = (x, z) => { const k = cell(x, z); return k < 0 ? 0 : bytes[k * 4 + 3] / 255; };
/** trees: count, x[], z[], size[], kind[]; shapes: R of each kind, foot radius of each kind; ponds: [[[x, z], ...], ...] */
export function growCover(trees, shapes, ponds = []) {
  const {w, h, m} = COVER, c = new Float32Array(N), g = new Float32Array(N);
  for (let t = 0; t < trees.count; t++) { const q = trees.kind[t]; if (q > 8) continue; const x = (trees.x[t] - COVER.x) / m, z = (trees.z[t] - COVER.z) / m, s = trees.size[t], r = shapes[q].R * s * 1.05 / m; if (x < -r || z < -r || x > w + r || z > h + r) continue; const a = q > 5 ? .6 : .95;
    for (let j = Math.max(0, Math.ceil(z - r)); j < Math.min(h, z + r); j++) for (let i = Math.max(0, Math.ceil(x - r)); i < Math.min(w, x + r); i++) { const d = ((i - x) ** 2 + (j - z) ** 2) / (r * r); if (d < 1) { const v = a * (1 - d); c[j * w + i] += v; if (q > 5) g[j * w + i] += v; } }
    const f = Math.max((shapes[q].foot * s * 2.6 + .7) / m, LIGHT ? .95 : 0), i0 = Math.round(x), j0 = Math.round(z); for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) if (i >= 0 && j >= 0 && i < w && j < h) { const v = 255 * Math.max(0, 1 - Math.hypot(i - x, j - z) / f), k = (j * w + i) * 4 + 1; if (v > bytes[k]) bytes[k] = v; } }
  const EDGE = LIGHT ? 1 : 3, box = A => { for (const along of [1, w]) { const B = new Float32Array(N), n = along === 1 ? w : h, rows = along === 1 ? h : w, step = along === 1 ? w : 1; for (let r = 0; r < rows; r++) { let s = 0; const o = r * step; for (let i = -EDGE; i <= EDGE; i++) s += A[o + Math.max(0, i) * along]; for (let i = 0; i < n; i++) { B[o + i * along] = s / (EDGE * 2 + 1); s += A[o + Math.min(n - 1, i + EDGE + 1) * along] - A[o + Math.max(0, i - EDGE) * along]; } } A = B; } return A; };
  const C = box(c), G = box(g); for (let k = 0; k < N; k++) if (C[k] > .002) { bytes[k * 4] = 255 * clamp01(C[k] * 1.35); bytes[k * 4 + 2] = 255 * clamp01(G[k] / C[k]); }
  for (const P of ponds) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1; for (let q = 0; q < n; q++) { const x = (a[0] + (b[0] - a[0]) * q / n - COVER.x) / m, z = (a[1] + (b[1] - a[1]) * q / n - COVER.z) / m; for (let j = Math.floor(z) - 3; j <= z + 3; j++) for (let i2 = Math.floor(x) - 3; i2 <= x + 3; i2++) if (i2 >= 0 && j >= 0 && i2 < w && j < h) { const v = 255 * clamp01(1.15 - Math.hypot(i2 - x, j - z) / (4.5 / m)), k = (j * w + i2) * 4 + 3; if (v > bytes[k]) bytes[k] = v; } } }
  coverT.needsUpdate = true;
}
/* ---- the holes: 40 x 20 m of leaves with soft gaps, repeated ---- */
export const GAP = [40, 20], HOLES = []; const W = 512, H = 256, px = W / GAP[0]; for (let i = 0; i < 104; i++) HOLES.push([rnd(i * 4 + 501) * W, rnd(i * 4 + 502) * H, (.40 + 1.35 * rnd(i * 4 + 503) ** 1.6) * px, (.34 + .85 * rnd(i * 4 + 504)) * px]);
export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); draw(g); return g.getImageData(0, 0, w, h).data; };
export const tileT = (d, w, h) => { const t = once(new THREE.DataTexture(d, w, h)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
export const gapT = (() => { const d = canvas(W, H, g => { g.globalCompositeOperation = 'lighter'; const wrap = (x, y, r, f) => { for (const a of [-W, 0, W]) for (const b of [-H, 0, H]) if (x + a > -r && x + a < W + r && y + b > -r && y + b < H + r) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
  for (const [x, y, a, b] of HOLES) wrap(x, y, Math.max(a, b) * 1.5, () => { g.scale(a, b); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1.25); q.addColorStop(0, '#fff'); q.addColorStop(.62, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1.25, 0, 6.3); g.fill(); });
  g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 900; i++) { const x = rnd(i * 5 + 901) * W, y = rnd(i * 5 + 902) * H, r = (.05 + .16 * rnd(i * 5 + 903)) * px; wrap(x, y, r * 4, () => { g.rotate(rnd(i * 5 + 904) * 6.3); g.fillStyle = 'rgba(0,0,0,.62)'; g.beginPath(); g.ellipse(0, 0, r * 2.2, r * .8, 0, 0, 6.3); g.fill(); }); } }); return tileT(new Uint8Array(d.buffer), W, H); })();
export const sideU = uniform(new THREE.Vector3(0, 0, 1)), topU = uniform(new THREE.Vector3(0, 1, 0));
export const aimGaps = () => { sideU.value.set(-KEY.z, 0, KEY.x).normalize(); topU.value.crossVectors(KEY, sideU.value).normalize(); if (topU.value.y < 0) topU.value.negate(); };
export const gapUV = p => vec2(dot(p, sideU), dot(p, topU)).div(vec2(...GAP)).add(vec2(sin(tU.mul(.8)).mul(.0011), sin(tU.mul(.63).add(1)).mul(.0016))), gapsAt = p => texture(gapT, gapUV(p)).r;
// how much sun reaches a point: all of it in the open, the pattern of holes under the canopy. open: 1 for the top of a crown
/** whoever looks away from the sun sees the lit side of things: every shadow hides behind the leaf that throws it. 0 with the sun ahead or beside, 1 with the sun in one's back. V: from the eye to the point */
export const inBack = V => smoothstep(.10, .85, dot(V, sunU).negate());
export const sunAtPoint = (p, cover, open = float(0)) => mix(float(1), gapsAt(p), clamp(cover.mul(1.7), 0, 1).mul(float(1).sub(open)));
