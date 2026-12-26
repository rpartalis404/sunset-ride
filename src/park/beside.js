// WHERE THINGS STAND BESIDE THE TRAIL: signs, lamps, benches, posts, fallen trunks. The bike may leave the tread by up to 2.6 m wherever the woods leave room for it (rules/room.js), and nothing that is built takes this away without need:
// a thing stands right behind the next trunk, where nobody could ride anyway, or far enough out. Afterwards everything solid within reach is written into standing.js (tools/checks/park.mjs compares).
//   const beside = makeBeside(way, world, lakes)
//   beside(s, side, r, {slip, see, high, near}) → {s, d, lost} or null       side: 1 = to the right on the way down, -1 = to the left; r: half its width; slip: how many meters along the trail it may move;
//                                                                            see: somebody on the way up reads it, so no trunk may stand before it; high: how far above or below the tread; near: how near to the tread's edge at the most
//   beside.free(s, side) → how far from the middle the bike may get on that side, for trunks alone
const {abs, max, min, floor, hypot, sign} = Math, TRUNK = [.50, .45, .55, .45, .45, .30, .80, .90, .45, .75, .85, .35], ARMS = .80, ROAM = 2.6, CELL = 8;
export function makeBeside(way, world, lakes) {
  const {roads, woods: {trees}} = world, grid = new Map(), key = (x, z) => floor(x / CELL) * 8192 + floor(z / CELL); for (let i = 0; i < trees.count; i++) if (trees.size[i]) { const k = key(trees.x[i], trees.z[i]), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
  const round = (x, z, r, f) => { const n = Math.ceil(r / CELL); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const i of grid.get(key(x + a * CELL, z + b * CELL)) ?? []) { if (!trees.size[i]) continue; const D = hypot(trees.x[i] - x, trees.z[i] - z); if (D < r) f(i, D, TRUNK[trees.kind[i]] * trees.size[i]); } };
  const free = (s, side) => { let m = way.half(s) + ROAM; const [x, z] = way.xz(s, side * (way.half(s) + 1.6)); round(x, z, 5, (i, D, t) => { const [q, d] = way.near(trees.x[i], trees.z[i]); if (d * side > 0 && abs(d) - t > .45 && abs(q - s) < t + 1.6) m = min(m, max(.35, abs(d) - t - ARMS)); }); return m; };
  const beside = (s0, side, r, {slip = 4.5, see = false, high = .9, near = .5} = {}) => { let best = null, least = 1e9;
    for (let k = 0; k * 1.5 <= slip; k++) for (const e of k ? [1, -1] : [1]) { const s = s0 + e * k * 1.5, h = way.half(s), lim = free(s, side), y = way.line(s);
      for (let out = near; out <= 3.8; out += .3) { const d = side * (h + out + r), [x, z] = way.xz(s, d); if (roads.at(x, z) < r + .3 || lakes.wet(x, z) > -r - .3 || abs(way.near(x, z)[1]) < h + out + r - .4 || abs(way.ground(x, z) - y) > high) continue; let hit = false; round(x, z, r + 1.6, (i, D, t) => { if (trees.kind[i] < 9 && D < r + t + .15) hit = true; }); if (hit) continue;
        const lost = max(0, lim - (abs(d) - r - ARMS)); let cost = lost + k * .06 + max(0, out - 1.2) * .10; if (cost >= least) continue;
        if (see) for (const a of [12, 20, 28]) { const [ex, ez] = way.xz(s + a, 0), dx = x - ex, dz = z - ez, L = hypot(dx, dz), seen = new Set(); for (let q = 1; q < L - 1.2; q += 3) round(ex + dx * q / L, ez + dz * q / L, 3, (i, D, t) => { if (seen.has(i)) return; const u = ((trees.x[i] - ex) * dx + (trees.z[i] - ez) * dz) / L; if (u > .5 && u < L - .8 && abs((trees.x[i] - ex) * dz - (trees.z[i] - ez) * dx) / L < (trees.kind[i] < 9 ? t + r * .5 : .9)) { seen.add(i); cost += .35; } }); }
        if (cost < least) { least = cost; best = {s, d, lost}; } } }
    return best; };
  return Object.assign(beside, {free, round});
}
