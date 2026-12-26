// EARTH OF MY OWN: a net of ground in the woods' own material, for a knoll or a bank that the survey does not have. Where the old ground is higher the net dives under it, so no seam shows.
import {groundM, meshOf} from '../trail/ground.js';
/** at(i, j) → [x, z] of a corner, h(x, z) → height of the new ground there (far below = none) */
export function earthNet(way, land, {name, nu, nv, at, h, max = 400, shadow = true, sink = .35}) {
  const p = [], n = [], tr = [], ty = [], ix = [], up = [], hill = (x, z) => Math.max(land.raw(x, z), h(x, z)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ys = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, z] = at(i, j), r = land.raw(x, z), y = h(x, z), dx = (hill(x + .5, z) - hill(x - .5, z)), dz = (hill(x, z + .5) - hill(x, z - .5)), l = Math.hypot(dx, 1, dz), [s, d] = way.near(x, z), on = y > r + .02; p.push(x, on ? y : r - sink, z); n.push(-dx / l, 1 / l, -dz / l); tr.push(s, Math.min(140, Math.abs(d)), way.half(s)); ty.push(0, 0, 0, 0); up.push(on); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); ys += hill(x, z); }
  const [a, b, c] = [[...at(0, 0)], [...at(1, 0)], [...at(0, 1)]], turn = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = j * (nu + 1) + i, B = A + 1, C = A + nu + 1, D = C + 1; if (!up[A] && !up[B] && !up[C] && !up[D]) continue; if (turn) ix.push(A, B, C, B, D, C); else ix.push(A, C, B, B, C, D); }
  const M = meshOf({p: Float32Array.from(p), n: Float32Array.from(n), tr: Float32Array.from(tr), ty: Uint8Array.from(ty), ix: Uint16Array.from(ix), mid: [(x0 + x1) / 2, ys / up.length, (z0 + z1) / 2], rad: Math.hypot(x1 - x0, z1 - z0) / 2 + 6}, groundM, name); M.userData = {max, noAO: true}; M.castShadow = shadow; return M;
}
