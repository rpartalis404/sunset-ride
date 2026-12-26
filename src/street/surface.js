// The drawn street: one sheet over road, curbs, sidewalks and yards. Its height is the same ground function the wheels use; the paint comes from distances in the shader (street/paint.js).
// Plain arrays, no three.js: this also runs in the worker.
import {W, AVE} from '../shared/frame.js';
import {JUDAH, SUNSET, A43} from '../world/land.js';
const both = ds => [...ds.slice(1).map(x => -x).reverse(), ...ds];
const KD = both([0, 2.2, 4.6, 6.3, 7.0, 7.53, 7.67, 8.1, 8.8, 9.8, 11, 12.2, 14, 17, 20, 24, 30, 38, 48, 60, 76, 92, 103.65]), JD = both([0, 2.0, 4.4, 6.6, 7.85, 8.6, 9.08, 9.22, 9.6, 10.4, 11.4, 12.2, 14, 17, 20, 24, 30, 38, 48, 60, 76, 92, 103.65]).map(d => d + JUDAH), FAR = both([0, 9.08, 9.22, 12.2, 17, 24, 38, 60, 103.65]).map(d => d + JUDAH);
const SOUTH = [-150, -134, -119];
const rows = (land, from, to, street, step) => {
  const as = []; for (let a = from; a < to; a += step) as.push(a); as.push(to); for (const v of land.aves) if (v > from - 12 && v < to + 12) for (const o of step > 6 ? [6.03, 6.17, 10.7] : [6.03, 6.17, 6.7, 7.5, 8.6, 10.7]) as.push(v - o, v + o); for (const o of [10.93, 11.07, 11.6, 12.4, 13.5]) as.push(SUNSET - o, SUNSET + o);
  if (step <= 6) { for (const s of [1, -1]) for (const a of land.drives[street + s]) as.push(a - 1.95, a - 1.35, a + 1.35, a + 1.95); for (const h of land.humps) if (h.street === street) for (const o of [-1, -.8, -.6, -.4, -.22, -.09, -.02]) as.push(h.a + o * h.up); for (const h of land.humps) if (h.street === street) for (const o of [.09, .3, .55, .8, 1]) as.push(h.a + o * h.down); }
  as.sort((x, y) => x - y); const A = []; for (const x of as) if (x >= from && x <= to && (!A.length || x - A.at(-1) > .045)) A.push(x); return A;
};
/** → [{p, st, ix, center, radius}] */
export function streetSheets(land, from = land.a0 + 2, to = 1560, long = 126, bare = null) {   // bare(a, d): places where another ground lies (the hill)
  const out = [], sheet = (A, D, street = '') => {
    for (let i = 0; i < A.length - 1;) {
      let j = i; while (j < A.length - 1 && A[j] - A[i] < long) j++; const m = D.length, n = j - i + 1, p = new Float32Array(n * m * 3), st = new Float32Array(n * m * 2), mended = new Float32Array(n * m), N = new Float32Array(n * m * 3), ix = new Uint32Array((n - 1) * (m - 1) * 6); let k = 0, q = 0, lo = 1e9, hi = -1e9;
      for (let r = 0; r < n; r++) for (const d of D) { const a = A[i + r], y = land.ground(a, d), [X, Y, Z] = W(a, d, y); p[k * 3] = X; p[k * 3 + 1] = Y; p[k * 3 + 2] = Z; st[k * 2] = a; st[k * 2 + 1] = d; if (street && Math.abs(d - (street === 'J' ? JUDAH : 0)) < 8.6) for (const h of land.humps) if (h.street === street && a - h.a > -1.02 && a - h.a < .32) { mended[k] = 1; break; } lo = Math.min(lo, y); hi = Math.max(hi, y);
        const e = .06, ga = (land.ground(a + e, d) - land.ground(a - e, d)) / (2 * e), gd = (land.ground(a, d + e) - land.ground(a, d - e)) / (2 * e), l = Math.hypot(ga, 1, gd), [nx, , nz] = [-(ga * -.998173 + gd * -.060421), 0, -(ga * .060421 + gd * -.998173)]; N[k * 3] = nx / l; N[k * 3 + 1] = 1 / l; N[k * 3 + 2] = nz / l; k++; }
      for (let r = 0; r < n - 1; r++) for (let c = 0; c < m - 1; c++) { const v = r * m + c; if (bare && bare((A[i + r] + A[i + r + 1]) / 2, (D[c] + D[c + 1]) / 2)) continue; ix[q++] = v; ix[q++] = v + 1; ix[q++] = v + m; ix[q++] = v + 1; ix[q++] = v + m + 1; ix[q++] = v + m; }
      const am = (A[i] + A[j]) / 2, dm = (D[0] + D.at(-1)) / 2; out.push({p, st, mended, n: N, ix: ix.slice(0, q), center: W(am, dm, (lo + hi) / 2), radius: Math.hypot((A[j] - A[i]) / 2, (D.at(-1) - D[0]) / 2, (hi - lo) / 2) + 1, a: [A[i], A[j]]}); i = j;
    }
  };
  sheet(rows(land, from, to, 'K', 4), [...SOUTH, ...KD], 'K'); if (to > A43 - 60) sheet(rows(land, Math.max(from, A43 - 60), to, 'J', 4), JD, 'J'); if (from < A43 - 60) sheet(rows(land, from, Math.min(to, A43 - 60), 'J', 12), FAR);
  return out;
}
