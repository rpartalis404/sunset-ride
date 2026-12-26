// THE LAKES IN NUMBERS: how far every place is from the shore (plus = in the water), how high the water stands, and the ground pressed down where water lies. No three.js.
import {ss, lerp, clamp01} from '../shared/frame.js';
import {vn} from './craft.js';
export const RISE = .03;   // the drawn surface stands this much above the survey's
const C = 2, EDGE = 20;    // the picture of distances: 2 m a point, up to 20 m from the shore
class Lake {
  constructor(name, y, shore, islands = []) {
    this.name = name; this.y = y + RISE; this.rings = [shore, ...islands]; const X = shore.map(p => p[0]), Z = shore.map(p => p[1]); this.x0 = Math.floor((Math.min(...X) - EDGE - 4) / C) * C; this.z0 = Math.floor((Math.min(...Z) - EDGE - 4) / C) * C; this.w = Math.ceil((Math.max(...X) + EDGE + 4 - this.x0) / C); this.h = Math.ceil((Math.max(...Z) + EDGE + 4 - this.z0) / C);
    const {w, h, x0, z0} = this, D = this.D = new Float32Array(w * h).fill(EDGE);
    for (const R of this.rings) for (let i = 0; i < R.length; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % R.length], dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz || 1, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - EDGE - x0) / C)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + EDGE - x0) / C)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - EDGE - z0) / C)), j1 = Math.min(h - 1, Math.ceil((Math.max(az, bz) + EDGE - z0) / C));
      for (let j = j0; j <= j1; j++) for (let a = i0; a <= i1; a++) { const x = x0 + a * C, z = z0 + j * C, t = clamp01(((x - ax) * dx + (z - az) * dz) / q), d = Math.hypot(x - ax - dx * t, z - az - dz * t), k = j * w + a; if (d < D[k]) D[k] = d; } }
    // inside or outside, row by row; islands turn it over again
    for (let j = 0; j < h; j++) { const z = z0 + j * C, cut = []; for (const R of this.rings) for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; if (a[1] > z !== b[1] > z) cut.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); } cut.sort((a, b) => a - b); for (let a = 0; a < w; a++) { const x = x0 + a * C; let n = 0; while (n < cut.length && cut[n] < x) n++; if (!(n & 1)) D[j * w + a] *= -1; } }
  }
  /** meters from the shore, plus = in the water. A little noise takes the straight lines of the record away */
  at(x, z) { const u = (x - this.x0) / C, v = (z - this.z0) / C, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= this.w - 1 || j >= this.h - 1) return -EDGE; const a = u - i, b = v - j, k = j * this.w + i, D = this.D; return lerp(lerp(D[k], D[k + 1], a), lerp(D[k + this.w], D[k + this.w + 1], a), b) + (vn(x * .21, z * .21, 3) - .5) * 1.5 + (vn(x * .06, z * .06, 5) - .5) * 1.6; }
}
/** L = lines.bin. Only the waters that are seen from the ride, and two small ones the lines do not hold */
export function makeLakes(L, extra = []) {
  const use = ['Blue Heron Lake', 'Lloyd Lake', 'Spreckels Lake', 'North Lake'], all = L.lakes.filter(l => use.includes(l.name)).map(l => new Lake(l.name, l.y, l.shore, l.islands)).concat(extra.map(e => new Lake(e.name, e.y, e.shore, e.islands ?? [])));
  const find = (x, z) => { for (const l of all) if (x > l.x0 && z > l.z0 && x < l.x0 + l.w * C && z < l.z0 + l.h * C) return l; return null; };
  const names = Object.fromEntries(all.map(l => [l.name.split(' ')[0].toLowerCase(), l]));   // blue, lloyd, spreckels, north ...
  /** what the ground must be at a place that was y: a bed under the water, a low rim around it */
  const keep = [], bed = (x, z, y, rim = true) => { const l = find(x, z); if (!l) return y; for (const k of keep) if (k(x, z)) return y; const d = l.at(x, z); if (d > -.4) return Math.min(y, l.y - .02 - .20 * Math.min(4.5, d + .4)); if (rim && d > -3 && y < l.y + .5) return Math.max(y, l.y + .05 + .10 * Math.min(1, -d - .4)); return y; };
  return {all, find, bed, keep, ...names, wet: (x, z) => find(x, z)?.at(x, z) ?? -EDGE, level: (x, z) => find(x, z)?.y ?? -99};
}
