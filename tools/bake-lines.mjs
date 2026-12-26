// Bakes the two lines that are ridden on land: a point and a height for every meter. -> public/bake/lines.bin
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {height, ROOT} from './raw.mjs';
import {world} from './geo.mjs';
import {writePack} from './pack.mjs';
const J = JSON.parse(readFileSync(join(ROOT, 'reference/route.json'))).lines, med = l => l.sort((x, y) => x - y)[l.length >> 1], out = {}, delta = {};
function whittaker(y, lambda) { const n = y.length, A = [new Float64Array(n).fill(1), new Float64Array(n), new Float64Array(n)], z = Float64Array.from(y); for (let i = 0; i < n - 2; i++) { const c = [1, -2, 1]; for (let p = 0; p < 3; p++) for (let q = p; q < 3; q++) A[q - p][i + p] += lambda * c[p] * c[q]; }
  for (let i = 0; i < n; i++) { for (let k = 1; k <= 2 && i + k < n; k++) { const f = A[k][i] / A[0][i]; for (let m = k; m <= 2; m++) A[m - k][i + k] -= f * A[m][i]; z[i + k] -= f * z[i]; A[k][i] = f; } } for (let i = 0; i < n; i++) z[i] /= A[0][i]; for (let i = n - 1; i >= 0; i--) for (let k = 1; k <= 2 && i + k < n; k++) z[i] -= A[k][i] * z[i + k]; return z; }
for (const id of ['skate', 'park']) {
  const line = J[id], P = []; for (const g of line.legs) { const q = g.points.map(p => world(...p)), S = [0]; for (let i = 1; i < q.length; i++) S.push(S[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); q.forEach((p, i) => P.push([...p, g.starts_at_m + S[i] / S.at(-1) * g.length_m])); }
  const n = Math.floor(line.length_m) + 1, x = new Float32Array(n), z = new Float32Array(n), raw = []; for (let s = 0, j = 1; s < n; s++) { while (j < P.length - 1 && P[j][2] < s) j++; const [a, b] = [P[j - 1], P[j]], f = Math.max(0, Math.min(1, (s - a[2]) / (b[2] - a[2] || 1))); x[s] = a[0] + (b[0] - a[0]) * f; z[s] = a[1] + (b[1] - a[1]) * f; }
  // the ground in the middle of the way: the middle one of five heights across it, then smoothed. On stairs less, so that the flights stay
  for (let s = 0; s < n; s++) { const i = Math.max(0, s - 1), j = Math.min(n - 1, s + 1), dx = x[j] - x[i], dz = z[j] - z[i], l = Math.hypot(dx, dz) || 1; raw.push(med([-1.4, -.7, 0, .7, 1.4].map(o => height(x[s] - dz / l * o, z[s] + dx / l * o)))); }
  const given = s => { const g = line.legs.findLast(g => g.starts_at_m <= s), u = Math.max(0, Math.min(1, (s - g.starts_at_m) / g.length_m)) * (g.heights_m.length - 1), i = Math.min(g.heights_m.length - 2, Math.floor(u)); return g.heights_m[i] + (g.heights_m[i + 1] - g.heights_m[i]) * (u - i); };
  const far = []; for (let s = 0; s < n; s++) { const e = raw[s] - given(s); if (Math.abs(e) > 1.2) far.push([s, +e.toFixed(1)]); if (!Number.isFinite(raw[s]) || id === 'park' && s > 812 && s < 849) raw[s] = given(s); }   // on the stone bridge the survey sees the lake console.log(id, n, 'm; heights more than 1.2 m from the checked line at', far.length, 'places', JSON.stringify(far.filter((_, i) => i % Math.ceil(far.length / 24 || 1) === 0)));
  const y = whittaker(raw, 30); out[id + 'X'] = x; out[id + 'Z'] = z; out[id + 'Y'] = Float32Array.from(y); const {title, legs, ...rest} = line; out[id] = {...rest, legs: legs.map(({points, heights_m, ...g}) => g)};
}
// the lakes of the park: shore and islands in the game's meters, and the height of the water (the survey is flat there)
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }, meters = r => r.map(p => world(...p).map(v => +v.toFixed(2)));
out.lakes = out.park.water.map(w => { const shore = meters(w.outline), islands = (w.islands ?? []).map(meters), xs = shore.map(p => p[0]), zs = shore.map(p => p[1]), h = []; for (let x = Math.min(...xs); x < Math.max(...xs); x += 4) for (let z = Math.min(...zs); z < Math.max(...zs); z += 4) if (inside(shore, x, z) && !islands.some(i => inside(i, x, z))) h.push(height(x, z)); const y = +med(h).toFixed(2); console.log(w.name, 'water at', y, 'm,', h.length * 16, 'm2'); return {name: w.name, shore, islands, y}; });
writePack('lines.bin', out);
