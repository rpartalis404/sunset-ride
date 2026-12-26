// Every building of the Sunset as plain records, and where its garage and driveway are. Used by the houses, the parked cars, the test riders and the gray boxes.
import {rnd} from '../shared/frame.js';
import {JUDAH} from '../world/land.js';
import {LOOK, garageRight} from './looks.js';
// treeGap(a, side): how near the closest street tree on Kirkham stands. The garage goes on the side without one
export function readLots(T, land) {
  const B = T.b, F = T.from, lots = []; let bi = 0; const curbTrees = {1: [], '-1': []}; for (const [a, d] of T.trees) if (Math.abs(d) > 6 && Math.abs(d) < 13) curbTrees[Math.sign(d)].push(a);
  const treeGap = (a, s) => { let m = 9; for (const x of curbTrees[s]) m = Math.min(m, Math.abs(x - a)); return m; };
  for (let q = 0; q < T.count; q++) {
    const n = B[bi], h = B[bi + 1] / 100, yr = B[bi + 2], f = B[bi + 3], color = B[bi + 4] < 0 ? null : [B[bi + 4], B[bi + 5], B[bi + 6]]; bi += 7; const P = [], x0 = F[q * 2] / 100, y0 = F[q * 2 + 1] / 100;
    let a0 = 1e9, a1 = -1e9, d0 = 1e9, d1 = -1e9; for (let k = 0; k < n; k++, bi += 2) { const a = x0 + B[bi] / 100, d = y0 + B[bi + 1] / 100; P.push([a, d]); a0 = Math.min(a0, a); a1 = Math.max(a1, a); d0 = Math.min(d0, d); d1 = Math.max(d1, d); }
    const b = {q, P, a0, a1, d0, d1, ca: (a0 + a1) / 2, cd: (d0 + d1) / 2, h, yr, f, color, front: null}; lots.push(b); if (!f) continue;
    // the footprint's own small bays are pressed flat: the front is one line, and the house front is built onto it
    const ax = f < 3 ? 0 : 1, s = f === 1 || f === 3 ? 1 : -1, ext = s > 0 ? (ax ? d1 : a1) : ax ? d0 : a0, on = P.filter(p => Math.abs(p[ax] - ext) < 2.1).map(p => p[1 - ax]), lo = Math.min(...on), hi = Math.max(...on), w = hi - lo;
    if (w <= 4 || w >= 13.5) continue;
    // u runs along the front from its left end, seen from the street. Facing +d (north) and standing in the street looking at it, left is where a is smaller... so the sign decides
    const left = ax ? (s > 0 ? lo : hi) : s > 0 ? hi : lo, dir = ax ? s : -s, along = u => left + dir * u, gw = .5 + Math.min(2.7, w * .36) / 2, side = Math.sign(b.cd) || 1;
    const street = ax ? Math.abs(b.cd) < 40 ? 'K' : Math.abs(b.cd - JUDAH) < 40 ? 'J' : '' : '', flip = garageRight(LOOK.get(q)) ?? (street === 'K' ? treeGap(along(gw), side) < treeGap(along(w - gw), side) : rnd(q * 7) < .5), g = along(flip ? w - gw : gw);
    b.front = {ax, s, ext, lo, hi, w, left, dir, flip, g, street};
    if (land && street && b.h > 2) { const o = street === 'K' ? 0 : JUDAH; if (Math.abs(ext - o) < 21) land.addDrive(street, Math.sign(b.cd - o), g); }
  }
  return lots;
}
