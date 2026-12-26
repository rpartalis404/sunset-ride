// THE GROUND of the streets: one function for the wheels, the camera, the houses and the drawn street. Street frame: a west, d north (frame.js).
//   const land = makeStreet(T)            T = the unpacked public/bake/street.bin
//   land.base(a, d)    the road and the lots as if there were no curbs          land.rise(a, d)   what curbs, driveways and sidewalks add to it
//   land.ground(a, d)  both together                                            land.curb(a, d)   meters to the curb line: above 0 is asphalt, below 0 sidewalk and lots
import {lerp, clamp01, ss} from '../shared/frame.js';
export const JUDAH = 207.3, LAWTON = -207.3, IRVING = 414.4, A43 = 945.35, SUNSET = 330.9, NINETEENTH = -1328.2;
export const RK = 7.6, RJ = 9.15, RA = 6.1, RS = 11, R19 = 10.4, WALK = 4.6, WALKJ = 3.05;   // half roadways of Kirkham, Judah, an avenue, Sunset Boulevard, 19th; sidewalks
export const CROSS = [[0, RK], [JUDAH, RJ], [LAWTON, 7.6], [IRVING, 7.6]];                      // the streets that run west: [d, half roadway]
/** utility poles of Kirkham stand on the north curb every 31.5 m, not in a crossing and not at Sunset Boulevard */
export const poleAt = land => { const out = []; for (let a = -1700; a < 945; a += 31.5) { const v = land.aveAt(a), wide = Math.abs(v - NINETEENTH) < 2 ? 14 : 9, x = Math.abs(a - v) < wide ? v + wide * (Math.sign(a - v) || 1) : a; if (x > 296 && x < 366) continue; out.push(x); } return out; };
export function makeStreet(T, shore = null) {   // shore = makeShore(shore.bin): west of a 1540 the ground is the beach's own (src/shore/ground.js)
  const {G, a0, d0, step: S, na, nd, unit, low, kirkham: K, judah: J, ave43: V} = T, aves = T.aves.filter(v => !/SUNSET/.test(v[1])).map(v => v[0]), LEN = (na - 1) * S;
  const nearest = Float32Array.from({length: LEN + 1}, (_, i) => aves.reduce((b, v) => Math.abs(v - a0 - i) < Math.abs(b - a0 - i) ? v : b, 1e9));   // the avenue nearest to every meter
  const aveAt = a => { const i = Math.round(a - a0); return nearest[i < 0 ? 0 : i > LEN ? LEN : i]; };
  // a power pole and a street tree never share one spot: the tree steps aside by three meters
  { const poles = poleAt({aveAt}); for (const t of T.trees) { const [a, d] = t; if (d > 6 && d < 13 && a > -1700 && a < 945) { const p = poles.reduce((b, q) => Math.abs(q - a) < Math.abs(b - a) ? q : b, 1e9); if (Math.abs(p - a) < 2.8) t[0] = p + 3.1 * (Math.sign(a - p) || 1); } else if (Math.abs(a - A43 - 6.85) < 3 && d > 20 && d < 189) { const o = (d - 26) % 33, e = o > 16.5 ? o - 33 : o; if (Math.abs(e) < 2.8) t[1] = d - e + 3.1 * (Math.sign(e) || 1); } } }
  // along the road the height is a soft curve through the baked points, so there is no kink every two meters
  const spline = (A, x) => { x = x < 1 ? 1 : x > A.length - 2.001 ? A.length - 2.001 : x; const i = Math.round(x), u = x - i; return (.5 * (.5 - u) ** 2 * A[i - 1] + (.75 - u * u) * A[i] + .5 * (.5 + u) ** 2 * A[i + 1]) * unit + low; };
  const raw = (a, d) => { let x = (a - a0) / S, y = (d - d0) / S; x = x < 0 ? 0 : x > na - 1.001 ? na - 1.001 : x; y = y < 0 ? 0 : y > nd - 1.001 ? nd - 1.001 : y; const i = x | 0, j = y | 0, u = x - i, v = y - j, k = i * nd + j; return ((G[k] * (1 - v) + G[k + 1] * v) * (1 - u) + (G[k + nd] * (1 - v) + G[k + nd + 1] * v) * u) * unit + low; };
  const profK = a => spline(K, (a - a0) / 2), profJ = a => spline(J, (a - a0) / 2), prof43 = d => spline(V, (d + 40) / 2);
  const outA = a => { const v = aveAt(a), da = Math.abs(a - v) - (Math.abs(v - NINETEENTH) < 2 ? R19 : RA), s = Math.abs(a - SUNSET) - RS; return da < s ? da : s; };   // meters beyond the edge of the nearest avenue, minus is inside it
  const outD = d => { let q = 99; for (const [c, r] of CROSS) { const x = Math.abs(d - c) - r; if (x < q) q = x; } return q; };
  // two strips of asphalt joined with corners of 3 m radius, as built
  const curb = (a, d) => { const X = 3 - outA(a), Y = 3 - outD(d); return (X > 0 || Y > 0 ? Math.hypot(X > 0 ? X : 0, Y > 0 ? Y : 0) : Math.max(X, Y)) - 3; };
  // driveways cut the curb of Kirkham and Judah: one number every 25 cm for each side. Filled by lots.js
  const DN = Math.ceil(LEN * 4), cuts = {K1: new Uint8Array(DN), 'K-1': new Uint8Array(DN), J1: new Uint8Array(DN), 'J-1': new Uint8Array(DN)}, drives = {K1: [], 'K-1': [], J1: [], 'J-1': []};
  const addDrive = (street, side, a) => { const k = street + side, A = cuts[k]; drives[k].push(a); for (let i = Math.floor((a - 2.2 - a0) * 4); i < (a + 2.2 - a0) * 4; i++) if (i >= 0 && i < DN) A[i] = Math.max(A[i], 255 * ss(2.0, 1.3, Math.abs(a0 + i / 4 - a))); };
  const cutAt = (a, d) => { const j = d > 100, o = j ? d - JUDAH : d; if (d < -40 || d > 250) return 0; const A = cuts[(j ? 'J' : 'K') + (o > 0 ? 1 : -1)], x = (a - a0) * 4, i = x | 0; return i < 0 || i > DN - 2 ? 0 : (A[i] + (A[i + 1] - A[i]) * (x - i)) / 255; };
  // swells: where a pipe trench was dug across the road and paved over, the asphalt stands a hand's breadth high and falls away behind. One number every 25 cm for each street
  const swells = {K: new Float32Array(DN), J: new Float32Array(DN)}, humps = [];
  const addSwell = (street, a, h = .085, up = 3.4, down = 1.7) => { const A = swells[street]; humps.push({street, a, h, up, down}); for (let i = Math.floor((a - up - a0) * 4); i < (a + down - a0) * 4; i++) if (i >= 0 && i < DN) { const x = a0 + i / 4 - a; A[i] = Math.max(A[i], h * (x < 0 ? ss(-up, -.15, x) : ss(down, .15, x))); } };
  const swellAt = (a, o, j) => { const A = j ? swells.J : swells.K, x = (a - a0) * 4, i = x | 0; if (i < 0 || i > DN - 2) return 0; const h = A[i] + (A[i + 1] - A[i]) * (x - i); return h ? h * ss(j ? RJ - .1 : RK - .1, j ? RJ - 1.3 : RK - 1.3, o) : 0; };
  const base = (a, d) => {
    let h = 0, w = 0; const e = Math.abs(d), f = Math.abs(d - JUDAH), g = Math.abs(a - A43);
    if (e < 24) { w = ss(24, 12.2, e); h = (profK(a) - .10 * Math.min(1, (d / RK) ** 2) + (e < RK ? swellAt(a, e, false) : 0)) * w; } else if (f < 24) { w = ss(24, 12.2, f); h = (profJ(a) - .10 * Math.min(1, (f / RJ) ** 2) + (f < RJ ? swellAt(a, f, true) : 0)) * w; }
    if (g < 20 && d > -30 && d < 240 && w < 1) { const v = ss(20, 10.7, g) * (1 - w) * ss(-30, -20, d) * ss(240, 230, d); h += (prof43(d) - .08 * Math.min(1, (g / RA) ** 2)) * v; w += v; }
    if (w < 1) h += raw(a, d) * (1 - w); if (shore && a > 1534) { const k = ss(1534, 1540, a); h += (shore.at(a, d) - h) * k; } return h;
  };
  const rise = (a, d) => { if (shore && a > 1540) return 0; const k = curb(a, d); if (k > .06) return 0; const cut = k > -1.6 ? cutAt(a, d) * ss(-1.6, -.1, k) : 0; return .15 * ss(.06, -.06, k) * (1 - cut * .85) + .02 * clamp01(-k / WALK); };
  return {T, shore, a0, len: LEN, aves, aveAt, raw, profK, profJ, prof43, outA, outD, curb, cuts, drives, addDrive, cutAt, swells, humps, addSwell, base, rise, ground: (a, d) => base(a, d) + rise(a, d)};
}
