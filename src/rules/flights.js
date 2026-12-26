// THE LONG STAIRS as data: where every nosing is, one about every 18 cm of height, in flights with landings between them. Rules, ground and drawing share it.
//   const F = flights(way, from, to, plan)   changes way.y to the line over the nosings, and returns {from, to, treads, risers, line(s), fine(s)}
//   plan(slope, k) → {n, rest, most}: the k-th flight has n steps, the landing before it is at least `rest` meters long, no tread deeper than `most`; n = 0: a plain path for one meter
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function flights(way, from, to, plan) {
  const Y = Float64Array.from(way.y), raw = s => { const i = clamp(Math.floor(s), 0, way.n - 2); return Y[i] + (Y[i + 1] - Y[i]) * (s - i); }, pts = [[from, raw(from)]], treads = [], risers = [];
  const drop = plan.rise ?? .18; let s = from, y = raw(from), last = from;
  const reach = (h, a) => { let q = a; while (q < to && raw(q) > h) q += .05; return Math.min(q, to); };
  for (let k = 0; s < to - .5;) {
    const slope = (raw(s) - raw(Math.min(to, s + 6))) / 6, {n, rest = 1, most = .36} = plan(slope, k);
    if (!n) { const e = Math.min(to, s + 1), h = Math.min(y, raw(e)); treads.push({s0: last, s1: e, y0: y, y1: h}); pts.push([e, h]); s = last = e; y = h; continue; }
    k++; const end = reach(y - n * drop, s + .5); if (end >= to - .01 && raw(to) > y - n * drop + .3) { const e = to; treads.push({s0: last, s1: e, y0: y, y1: Math.min(y, raw(e))}); pts.push([e, Math.min(y, raw(e))]); break; }
    const t = clamp((end - s - rest) / Math.max(1, n - 1), .2, most); let at = end - (n - 1) * t;
    for (let i = 0; i < n; i++, at += t) { treads.push({s0: last, s1: at, y0: y, y1: y}); pts.push([at, y]); risers.push({s: at, y, h: drop}); y -= drop; last = at; }
    pts.push([last + Math.min(.42, t * 1.2), y]); s = end + .02;
  }
  if (last < to) { const h = Math.min(y, raw(to)); treads.push({s0: last, s1: to, y0: y, y1: h}); pts.push([to, h]); }
  // the line the wheels follow, every 10 cm, its corners a little rounded
  const m = Math.round((to - from) * 10) + 1, L = new Float64Array(m); { let j = 0; for (let i = 0; i < m; i++) { const q = from + i / 10; while (j < pts.length - 2 && pts[j + 1][0] < q) j++; const [a, b] = pts[j], [c, d] = pts[j + 1]; L[i] = b + (d - b) * clamp((q - a) / Math.max(c - a, 1e-3), 0, 1); } }
  const soft = (A, w) => A.map((_, i) => { let v = 0; for (let k = -w; k <= w; k++) v += A[clamp(i + k, 0, m - 1)]; return v / (2 * w + 1); }), P = soft(L, 2), S = soft(P, 7), of = A => q => { const u = clamp((q - from) * 10, 0, m - 1.001), i = Math.floor(u); return A[i] + (A[i + 1] - A[i]) * (u - i); }, line = of(P), edge = of(S);
  for (let i = Math.ceil(from); i <= to; i++) way.y[i] = edge(i);
  return {from, to, treads, risers, line, edge, fine: q => q <= from || q >= to ? 0 : line(q) - way.at(way.y, q)};
}
