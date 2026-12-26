// The fine ground along the two lines where they leave the grid of the Sunset: the hill above 16th Avenue, and Golden Gate Park. Heights every 4 m, within 150 m of the line.
//   -> public/bake/hill.bin, public/bake/park.bin
import {height} from './raw.mjs';
import {writePack, readPack} from './pack.mjs';
const S = 4, REACH = 152, LOW = -5, UNIT = .01, L = readPack('lines.bin');
function bake(file, X, Z, from, to) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let s = from; s < to; s++) { x0 = Math.min(x0, X[s]); x1 = Math.max(x1, X[s]); z0 = Math.min(z0, Z[s]); z1 = Math.max(z1, Z[s]); }
  x0 = Math.floor((x0 - REACH) / S) * S; z0 = Math.floor((z0 - REACH) / S) * S; const nx = Math.ceil((x1 + REACH - x0) / S) + 1, nz = Math.ceil((z1 + REACH - z0) / S) + 1, near = new Uint8Array(nx * nz), r = Math.ceil(REACH / S);
  for (let s = from; s < to; s += 5) { const i = Math.round((X[s] - x0) / S), j = Math.round((Z[s] - z0) / S); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < nx && v < nz) near[v * nx + u] = 1; } }
  const raw = new Float32Array(nx * nz).fill(NaN); let bad = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (!near[j * nx + i]) continue; const x = x0 + i * S, z = z0 + j * S; let t = 0, w = 0; for (const [a, b, k] of [[0, 0, 3], [1.4, 0, 1], [-1.4, 0, 1], [0, 1.4, 1], [0, -1.4, 1], [1.3, 1.3, .7], [-1.3, 1.3, .7], [1.3, -1.3, .7], [-1.3, -1.3, .7]]) { const h = height(x + a, z + b); if (Number.isFinite(h)) { t += h * k; w += k; } } if (w) raw[j * nx + i] = t / w; else bad++; }
  // one light blur, then steps of a centimeter. Outside the reach the last value goes on, which costs nothing in the file
  const H = new Uint16Array(nx * nz); let last = 0, n = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (Number.isNaN(raw[k])) { H[k] = last; continue; } let t = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = raw[(j + b) * nx + i + a]; if (j + b < 0 || j + b >= nz || i + a < 0 || i + a >= nx || !(q > -50)) continue; const g = a || b ? (a && b ? .35 : .7) : 2.4; t += q * g; w += g; } last = H[k] = Math.max(0, Math.min(65535, Math.round((t / w - LOW) / UNIT))); n++; }
  console.log(file, nx + ' x ' + nz, n, 'heights', bad, 'without a record'); writePack(file, {x0, z0, step: S, nx, nz, low: LOW, unit: UNIT, reach: REACH, H}, {H: 1});
}
bake('hill.bin', L.skateX, L.skateZ, 0, 2830); bake('park.bin', L.parkX, L.parkZ, 0, L.parkX.length);
