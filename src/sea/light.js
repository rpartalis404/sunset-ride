// LIGHT IN THE WATER: a table that slides along with the wave, no shadow map. All in wave heights, so it serves waves of every height. Lifted from reference/wave.html, section 4.
//   const L = lightStatic()                 once, in the worker (about a tenth of a second): the columns of water, and the open sky each point sees
//   const light = new Light(L)              light.bake([x, y, z] toward the sun in the wave's own frame, ms)   light.sunOn(s, u)
import {NK, cell, rowOf, run, clampJ, ease, ahead, squeeze} from './shape.js';
export const LU = 112, MURK = 1.92;                              // MURK: how fast green light dies in the water, per wave height
const NX = 200, warp = a => Math.asinh((a + 1.5) / 2), LO = warp(-70), SC = (NK - 1) / (warp(45) - LO);
const ROW = Int16Array.from({length: 1800}, (_, i) => Math.round(clampJ(rowOf(i / 20 - 45), 0, NK - 1)));
let floor, layers;                                               // each column of water: its surface, and the underside and top of a lip above it
/** Wave heights of water along a ray. The steps grow, because far water needs less care */
function waterAlong(x, y, z, dx, dy, dz, step, grow, steps) {
  let l = step / 2, wet = 0;
  for (let n = 0; n < steps; n++) {
    const Y = y + dy * l; if (Y > 1.25) break;
    const i = Math.round((x + dx * l + 7) / .07), k = ROW[clampJ((z + dz * l + 45) * 20 | 0, 0, 1799)] * NX + i;
    if (i < 0 || i >= NX ? Y < 0 : Y < floor[k * 3] || layers[k] === 3 && Y > floor[k * 3 + 1] && Y < floor[k * 3 + 2]) wet += step;
    l += step / 2; step *= grow; l += step / 2;
  }
  return wet;
}
/** what no sun changes: the columns, and for each point its place and the open sky it sees (g = how much, ba = x and z of the way there) */
export function lightStatic() {
  floor = new Float32Array(NK * NX * 3).fill(1e3); layers = new Uint8Array(NK * NX); const spots = new Float32Array(NK * LU * 3), sky = new Float32Array(NK * LU * 3);
  for (let r = 0; r < NK; r++) for (let j = 0, a = cell(r, 0); j < 256; j++) {
    const b = cell(r, (j + 1) / 256), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]);
    for (let i = Math.ceil((x0 + 7) / .07); i * .07 - 7 < x1; i++) if (i >= 0 && i < NX) { const k = r * NX + i; if (layers[k] < 3) floor[k * 3 + layers[k]++] = a[1] + (b[1] - a[1]) * (i * .07 - 7 - a[0]) / (b[0] - a[0]); }
    a = b;
  }
  for (let k = 0; k < NK * NX; k++) { if (!layers[k]) floor[k * 3] = 0; floor.subarray(k * 3, k * 3 + 3).sort(); }
  const dome = Array.from({length: 22}, (_, i) => { const y = (i + .5) / 22, f = i * 2.39996, r = Math.sqrt(1 - y * y); return [r * Math.cos(f), y, r * Math.sin(f)]; });
  for (let r = 0, k = 0; r < NK; r++) for (let j = 0; j < LU; j++, k++) {
    const u = j / (LU - 1) * 1.6 - .5, c = cell(r, u), e = cell(r, u + .006), f = cell(r, u - .006), flat = u <= .006, tx = flat ? -1 : e[0] - f[0], ty = flat ? 0 : e[1] - f[1], l = Math.hypot(tx, ty) || 1, nx = ty / l, ny = -tx / l;
    const p = [c[0] + run(u) / 3 + nx * .02, c[1] + ny * .02, 2 * Math.sinh(LO + r / SC) - 1.5], way = [0, 0, 0]; let open = 0, all = 0; spots.set(p, k * 3);
    for (const d of dome) { const w = Math.max(0, d[0] * nx + d[1] * ny) + .12, v = Math.exp(-2.4 * waterAlong(...p, ...d, .073, 1.13, 26)) * w; all += w; open += v; d.forEach((x, i) => way[i] += x * v); }
    const b = Math.hypot(...way) || 1; sky.set([open / all, way[0] / b, way[2] / b], k * 3);
  }
  return {floor, layers, spots, sky};
}
export class Light {
  /** half: the engine's float to half float */
  constructor(fixed, half) { ({floor, layers} = fixed); this.spots = fixed.spots; this.half = half; this.data = new Uint16Array(NK * LU * 4); this.fresh = new Float32Array(NK * LU); this.rays = null; this.spot = 0; this.done = ''; this.ready = 0; for (let k = 0; k < NK * LU; k++) for (let c = 0; c < 3; c++) this.data[k * 4 + 1 + c] = half(fixed.sky[k * 3 + c]); }
  /** r = share of green light that reaches the point through the water. Call it every picture: it works for about ms milliseconds, and the water keeps the last finished table until the next is ready. Returns true when a new one is */
  bake([x, y, z], ms = 1) {
    const until = performance.now() + ms, name = x.toFixed(3) + y.toFixed(3) + z.toFixed(3), N = NK * LU, {spots, fresh, half, data} = this;
    if (!this.rays) { if (name === this.done) return false; this.done = name; this.spot = 0; const low = Math.max(y, .007); this.rays = [[0, .014], [.013, -.007], [-.013, -.007]].map(([a, b]) => [x - z * a, Math.max(low + b, .004), z + x * a]); }   // three rays over the disc: soft shadows
    do { for (const end = this.spot + 16; this.spot < end; this.spot++) { const k = this.spot; let sum = 0; for (const d of this.rays) sum += Math.exp(-MURK * waterAlong(spots[k * 3], spots[k * 3 + 1], spots[k * 3 + 2], d[0], d[1], d[2], .047, 1.055, 58)) / 3; fresh[k] = sum; } } while (this.spot < N && performance.now() < until);
    if (this.spot < N) return false;
    const line = ease(.6, .9, Math.abs(z)) * .8; if (line) for (let k = 0; k < N; k++) fresh[k] += (1 - fresh[k]) * line;   // the sun straight down the line: the shadow of the shoulder ahead is only a few rows of this table wide, and it stood on the face like a dark box. Out there the light comes from everywhere anyway
    const at = (k, v) => fresh[k] ?? v; for (let k = 0; k < N; k++) { const v = fresh[k]; data[k * 4] = half(v * .4 + (at(k - LU, v) + at(k + LU, v)) * .22 + (at(k - 2 * LU, v) + at(k + 2 * LU, v)) * .08); }   // rows mixed with their neighbors: softer shadow edges
    this.rays = null; this.ready++; return true;
  }
  /** 0 to 1: how much sun reaches a place on the surface, for lighting whatever rides there */
  sunOn(s, u) { return this.fresh[Math.round(clampJ(rowOf(squeeze(ahead(s))), 0, NK - 1)) * LU + Math.round(clampJ((u + .5) / 1.6, 0, 1) * (LU - 1))] ** 2; }
}
