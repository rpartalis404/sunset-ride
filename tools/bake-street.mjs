// Bakes the grid of the Sunset: ground, street profiles, buildings, trees, everything that stands on the street. -> public/bake/street.bin
// Street frame: a = meters west of 33rd Avenue, d = meters north of the middle of Kirkham.
import {json, many, height, photo} from './raw.mjs';
import {world, toAD, fromAD} from './geo.mjs';
import {writePack} from './pack.mjs';
export const A0 = -1720, A1 = 2000, D0 = -340, D1 = 660, S = 4, UNIT = .005;   // heights in steps of 5 mm above -5 m
const H = (a, d) => height(...fromAD(a, d)), med = l => l.sort((x, y) => x - y)[l.length >> 1], q16 = h => Math.max(0, Math.min(65535, Math.round((h + 5) / UNIT)));

/* ---- ground: a smooth grid every 4 m, and the middle of the streets that are ridden every 2 m ---- */
const na = (A1 - A0) / S + 1, nd = (D1 - D0) / S + 1, G = new Uint16Array(na * nd);
{ const raw = new Float32Array(na * nd); for (let i = 0; i < na; i++) for (let j = 0; j < nd; j++) { const a = A0 + i * S, d = D0 + j * S; raw[i * nd + j] = (H(a, d) * 2 + H(a + 1.6, d) + H(a - 1.6, d) + H(a, d + 1.6) + H(a, d - 1.6)) / 6; }
  // one light blur takes out cellar entrances and walls, keeps every slope
  for (let i = 0; i < na; i++) for (let j = 0; j < nd; j++) { let s = 0, w = 0; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { const k = (2 - Math.abs(x)) * (2 - Math.abs(y)); s += k * raw[Math.max(0, Math.min(na - 1, i + x)) * nd + Math.max(0, Math.min(nd - 1, j + y))]; w += k; } G[i * nd + j] = q16(s / w); } }
// Whittaker smoothing with second differences: moves the road by about 2 cm and takes out every kink
function whittaker(y, lambda) { const n = y.length, A = [new Float64Array(n), new Float64Array(n), new Float64Array(n)], z = Float64Array.from(y); for (let i = 0; i < n; i++) A[0][i] = 1; for (let i = 0; i < n - 2; i++) { const c = [1, -2, 1]; for (let p = 0; p < 3; p++) for (let q = p; q < 3; q++) A[q - p][i + p] += lambda * c[p] * c[q]; }
  for (let i = 0; i < n; i++) { for (let k = 1; k <= 2 && i + k < n; k++) { const f = A[k][i] / A[0][i]; for (let m = k; m <= 2; m++) A[m - k][i + k] -= f * A[m][i]; z[i + k] -= f * z[i]; A[k][i] = f; } } for (let i = 0; i < n; i++) z[i] /= A[0][i]; for (let i = n - 1; i >= 0; i--) for (let k = 1; k <= 2 && i + k < n; k++) z[i] -= A[k][i] * z[i + k]; return z; }
const along = (from, to, at) => { const v = []; for (let s = from; s <= to; s += 2) v.push(med([-2.4, -1.2, 0, 1.2, 2.4].map(o => at(s, o)))); return Uint16Array.from(whittaker(v, 14), q16); };
const kirkham = along(A0, 1700, (a, o) => H(a, o)), judah = along(A0, 1700, (a, o) => H(a, 207.3 + o)), ave43 = along(-40, 260, (d, o) => H(945.35 + o, d));

/* ---- the avenues, from the street records ---- */
const streets = json('streets.json').map(s => ({n: (s.street + ' ' + (s.st_type ?? '')).trim(), layer: s.layer, p: s.line.coordinates.map(c => toAD(world(...c)))})), aves = [];
for (const s of streets) if (/^(\d+\w\w AVE|LA PLAYA|SUNSET BLVD)/.test(s.n)) for (let i = 1; i < s.p.length; i++) { const [p, q] = [s.p[i - 1], s.p[i]]; if (p[1] * q[1] <= 0 && Math.abs(q[1] - p[1]) > 5) { const a = p[0] + (q[0] - p[0]) * p[1] / (p[1] - q[1]); if (a > A0 && a < 1600 && !aves.some(v => Math.abs(v[0] - a) < 5)) aves.push([+a.toFixed(1), s.n.replace(/^0/, '')]); } }
aves.sort((x, y) => x[0] - y[0]);

/* ---- buildings: outline moved onto the street's grid, height, year, the side it faces, the color of its roof ---- */
const ACROSS = {KIRKHAM: 0, JUDAH: 207.3, LAWTON: -207.3, IRVING: 414.4, MORAGA: -413.6, LINCOLN: 623.8}, info = new Map(); for (const h of many('houses')) if (!info.has(h.parcel_number)) info.set(h.parcel_number, h);
const area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export const roofColor = (inside, x0, x1, z0, z1) => { const c = [[], [], []]; for (let x = x0 + .8; x < x1; x += 1.6) for (let z = z0 + .8; z < z1; z += 1.6) if (inside(x, z)) { const p = photo(x, z); if (p) p.forEach((v, k) => c[k].push(v)); } return c[0].length >= 6 ? c.map(med) : null; };
export const insideBy = (P, m) => (x, z) => { let c = false, near = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); near = Math.min(near, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return c && near >= m; };
const lots = new Map(), all = [];
for (const f of many('buildings')) {
  const g = f.geometry, p = f.properties, parts = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates], h = Math.min(+p.hgt_median_m || 0, 60); if (h < 2.5 || p.mblr === 'SF2724003') continue;
  for (const poly of parts) { const w = poly[0].slice(0, -1).map(c => { const [x, z] = world(...c); return [x + 1.7, z + .8]; }), P = w.map(toAD), ca = P.reduce((s, q) => s + q[0], 0) / P.length, cd = P.reduce((s, q) => s + q[1], 0) / P.length; if (ca < A0 + 20 || ca > 1560 || cd < D0 + 10 || cd > 640) continue; const b = {P, w, ca, cd, h, id: (p.mblr ?? '').slice(2), size: area(P)}; all.push(b); (lots.get(b.id) ?? lots.set(b.id, []).get(b.id)).push(b); }
}
const out = [], from = [], near = []; let faced = 0, colored = 0; all.sort((x, y) => x.ca - y.ca || x.cd - y.cd);
for (const b of all) {
  // corners that lie on the straight line between their neighbors say nothing. One at a time: many real corners are stored as two points side by side, and each of the two would excuse the other
  let P = b.P.slice(); for (let i = 0; i < P.length && P.length > 3;) { const n = P.length, p = P[i], q = P[(i + n - 1) % n], r = P[(i + 1) % n], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; if (Math.abs((p[0] - q[0]) * (r[1] - q[1]) - (p[1] - q[1]) * (r[0] - q[0])) / l > .12) i++; else { P.splice(i, 1); i = Math.max(0, i - 1); } } if (P.length < 3) continue; if (P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0) P.reverse();
  const rec = info.get(b.id), main = b.size > 28 && lots.get(b.id).every(o => o === b || o.size < b.size), a0 = Math.min(...P.map(p => p[0])), a1 = Math.max(...P.map(p => p[0])), d0 = Math.min(...P.map(p => p[1])), d1 = Math.max(...P.map(p => p[1])); let face = 0, year = rec ? +rec.year_property_built : 0; if (!(year > 1880 && year < 2026)) year = 0;
  if (main) { const m = rec?.property_location.slice(10, 32).trim().replace(/\s+/g, ' ').match(/^(\S+(?: \S+)?) (AV|ST|WY|BL|HW)$/)?.[1]; let ax = null, to = null;
    if (m && ACROSS[m] !== undefined) { ax = 1; to = ACROSS[m]; } else if (m && /^\d/.test(m)) { const v = aves.find(v => v[1].startsWith(m.replace(/^0/, '') + ' ')); if (v) { ax = 0; to = v[0]; } }
    const gap = (ax, to) => ax ? (to > b.cd ? to - d1 : d0 - to) : to > b.ca ? to - a1 : a0 - to; if (ax === null || gap(ax, to) > 21 || gap(ax, to) < 5) { ax = null; let best = 17; for (const v of Object.values(ACROSS)) if (gap(1, v) < best && gap(1, v) > 5) { best = gap(1, v); ax = 1; to = v; } for (const v of aves) if (gap(0, v[0]) < best && gap(0, v[0]) > 5) { best = gap(0, v[0]); ax = 0; to = v[0]; } }
    if (ax !== null) { face = ax ? (to > b.cd ? 3 : 4) : to > b.ca ? 1 : 2; faced++; } }
  const xs = b.w.map(p => p[0]), zs = b.w.map(p => p[1]), c = roofColor(insideBy(b.w, 1.2), Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)) ?? roofColor(insideBy(b.w, .4), Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)); if (c) colored++;
  out.push(P.length, Math.round(b.h * 100), year, face, c ? c[0] : -1, c ? c[1] : -1, c ? c[2] : -1); const o = P[0].map(v => Math.round(v * 100)); from.push(...o); for (const p of P) out.push(Math.round(p[0] * 100) - o[0], Math.round(p[1] * 100) - o[1]); near.push(b);   // centimeters from the first corner
}
console.log(near.length, 'buildings,', faced, 'with a front,', colored, 'with their own roof color');

/* ---- what stands on the street ---- */
const at = o => { const s = o.shape ?? o.line; if (s?.type === 'Point') return toAD(world(...s.coordinates)); if (o.latitude) return toAD(world(+o.longitude, +o.latitude)); if (s?.type === 'LineString') { const p = s.coordinates[s.coordinates.length >> 1]; return toAD(world(...p)); } return null; };
const here = p => p && p[0] > A0 && p[0] < 1700 && p[1] > D0 && p[1] < 640, round = p => p.map(v => +v.toFixed(1));
const KIND = s => /Metrosideros/.test(s) ? 0 : /cupressus|cypress|pinus|pine/i.test(s) ? 1 : /cordyline|dracaena|yucca/i.test(s) ? 2 : /palm|phoenix|washingtonia|syagrus/i.test(s) ? -1 : /acacia|myopor|pittosp|karo|ceanothus|melaleuca|callistemon|laur|ficus/i.test(s) ? 3 : 4;
const trees = []; for (const t of json('trees.json')) { const p = at(t); if (!here(p) || KIND(t.species) < 0 || trees.some(q => Math.abs(q[0] - p[0]) < 2.5 && Math.abs(q[1] - p[1]) < 2.5)) continue; trees.push([...round(p), KIND(t.species)]); }
const list = (n, f) => json(n).map(o => { const p = at(o); return here(p) ? f(o, round(p)) : null; }).filter(Boolean);
const stops = list('street-stops.json', (o, p) => [...p, o.st_facing, o.street, o.x_street]), signals = list('street-signals.json', (o, p) => o.type === 'SIGNAL' ? [...p, o.street1, o.street2] : null), humps = list('street-humps.json', (o, p) => /Complete/.test(o.current_status) && /hump|cushion|lump|table/i.test(o.tc_measure) ? [...p, o.streetname, o.from_st] : null), circles = list('street-circles.json', (o, p) => /Complete/.test(o.current_status) ? [...p, o.streetname, o.from_st, o.tc_measure] : null);
const lamps = list('street-signs.json', (o, p) => /LIGHT POLE/i.test(o.sign_support ?? '') ? p : null).filter((p, i, l) => l.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 4) === i), bins = list('street-bins.json', (o, p) => p), racks = list('street-racks.json', (o, p) => p), muni = list('street-muni.json', (o, p) => [...p, o.stopname]), crosswalks = list('street-crosswalks.json', (o, p) => p);
const signs = list('street-signs.json', (o, p) => /^(R1-1|R1-3|D3|W17|W8|R7|R8|TSUN|EM)/i.test(o.sign_code) || /STREET NAME|TSUNAMI|STREET CLEAN|HUMP/i.test(o.legend ?? '') ? [...p, (o.legend ?? '').slice(0, 40), o.corner_side_facing ?? ''] : null);
const asphalt = json('street-asphalt.json').map(o => { const [p, q] = [o.line.coordinates[0], o.line.coordinates.at(-1)].map(c => toAD(world(...c))); return here(p) || here(q) ? [o.street_name, ...round(p), ...round(q), Math.round(+o.pci_score)] : null; }).filter(Boolean);
console.log({aves: aves.length, trees: trees.length, stops: stops.length, signals: signals.length, humps: humps.length, circles: circles.length, lamps: lamps.length, bins: bins.length, racks: racks.length, muni: muni.length, crosswalks: crosswalks.length, signs: signs.length, asphalt: asphalt.length});
writePack('street.bin', {a0: A0, d0: D0, step: S, na, nd, low: -5, unit: UNIT, aves, trees, stops, signals, humps, circles, lamps, bins, racks, muni, asphalt, count: near.length, G, kirkham, judah, ave43, b: Int16Array.from(out), from: Int32Array.from(from)}, {G: 1, kirkham: 1, judah: 1, ave43: 1, from: 2});
