// Bakes the upper city: every building beside the hill line, La Avanzada to 16th Avenue, with its real outline, height, year, roof color and the side it faces. -> public/bake/upper.bin
import {json, many} from './raw.mjs';
import {world, toAD} from './geo.mjs';
import {writePack, readPack} from './pack.mjs';
import {roofColor, insideBy, simple, boxOf, nearLine, bandOf, area} from './plan.mjs';
const L = readPack('lines.bin'), hill = nearLine(L.skateX, L.skateZ, 0, 2800);
const streets = new Map(), all = [], full = {}; for (const s of json('streets.json')) { if (!s.line) continue; const p = s.line.coordinates.map(c => world(...c)); if (!p.some(([x, z]) => hill(x, z) < 300)) continue; full[s.street] = (s.street + ' ' + (s.st_type ?? '')).trim().replace(/^0/, ''); if (!streets.has(s.street)) streets.set(s.street, []); streets.get(s.street).push(p); all.push(p); }
const nearest = (lines, x, z) => { let b = 1e9, r = null; for (const p of lines) for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), u = ax + dx * t, v = az + dz * t, d = Math.hypot(u - x, v - z); if (d < b) { b = d; r = [u, v, d]; } } return r; };
const info = new Map(); for (const h of many('houses')) if (!info.has(h.parcel_number)) info.set(h.parcel_number, h);
const list = [], lots = new Map(), lost = {}, gap = [], GAP = -1700;   // gap: bake-street.mjs begins at a = -1700, the hill ends at -1716 (bandOf in plan.mjs): what stands between them belongs to neither, and comes at the end of the list
for (const f of many('buildings')) { const p = f.properties, h = Math.min(+p.hgt_median_m || 0, 70); if (h < 2.5 || p.mblr === 'SF2724003') continue;
  for (const poly of f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates]) { const w = poly[0].slice(0, -1).map(c => { const [x, z] = world(...c); return [x + 1.7, z + .8]; }); if (w.length < 3) continue; const box = boxOf(w); if (box.area < 14) continue; const at = toAD([box.x, box.z]), band = bandOf(...at, box.x, box.z, hill), between = band === 1 && at[0] <= GAP && hill(box.x, box.z) < 90; if (band !== 2 && !between) continue;
    const b = {w, box, h, id: (p.mblr ?? '').slice(2)}; (between ? gap : list).push(b); (lots.get(b.id) ?? lots.set(b.id, []).get(b.id)).push(b); } }
const out = [], from = []; let faced = 0, colored = 0; list.sort((a, b) => a.box.x - b.box.x || a.box.z - b.box.z); list.push(...gap.sort((a, b) => a.box.z - b.box.z || a.box.x - b.box.x));   // after the sorting, so that no lot changes its number (the table of the houses and the rules go by it)
for (const b of list) { const P = simple(b.w); if (P.length < 3) continue; if (area(P) < 0) P.reverse();
  const rec = info.get(b.id), {x, z} = b.box; let yr = rec ? +rec.year_property_built : 0, st = rec ? Math.round(+rec.number_of_stories) || 0 : 0, th = 32767; if (!(yr > 1880 && yr < 2026)) yr = 0;
  if (b.box.area > 34 && lots.get(b.id).every(o => o === b || o.box.area < b.box.area)) {
    const name = rec?.property_location.slice(10, 30).trim().replace(/\s+/g, ' '), own = streets.get(name); if (name && !own) lost[name] = (lost[name] ?? 0) + 1;
    let q = own && nearest(own, x, z); if (!q || q[2] > 48) q = nearest(all, x, z);
    if (q && q[2] < 48) { const ux = (q[0] - x) / q[2], uz = (q[1] - z) / q[2], top = Math.max(...P.map(p => p[0] * ux + p[1] * uz)); let best = 0;
      P.forEach((A, i) => { const C = P[(i + 1) % P.length], dx = C[0] - A[0], dz = C[1] - A[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, t = nx * ux + nz * uz, e = (A[0] + C[0]) / 2 * ux + (A[1] + C[1]) / 2 * uz, v = l * Math.max(0, t) ** 3 * (top - e < 4 ? 1 : .2); if (v > best) { best = v; th = Math.atan2(nx, -nz); } });
      if (best > 1.5) { th = Math.round(th * 1e4); faced++; } else th = 32767; } }
  const xs = b.w.map(p => p[0]), zs = b.w.map(p => p[1]), B = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], c = roofColor(insideBy(b.w, 1.2), ...B) ?? roofColor(insideBy(b.w, .4), ...B); if (c) colored++;
  out.push(P.length, Math.round(b.h * 100), yr, st, th, ...(c ?? [-1, -1, -1])); const o = P[0].map(v => Math.round(v * 100)); from.push(...o); for (const p of P) out.push(Math.round(p[0] * 100) - o[0], Math.round(p[1] * 100) - o[1]); }
console.log(from.length / 2, 'buildings on the hill,', faced, 'with a front,', colored, 'with their own roof color', Object.keys(lost).length ? 'streets not found: ' + JSON.stringify(lost) : '');
/* ---- the streets that meet the ride or run beside it, as points every 3 m; where the ride itself lies on them they are left out ---- */
const onLine = (x, z) => { let b = 1e9, s = 0; for (let i = 0; i < 2800; i++) { const d = Math.hypot(L.skateX[i] - x, L.skateZ[i] - z); if (d < b) { b = d; s = i; } } return [b, s]; }, roads = [], REACH = 124;
for (const [name, lines] of streets) { const rest = lines.map(l => l.slice()), chains = []; while (rest.length) { let c = rest.pop(), go = true; while (go) { go = false; for (let i = 0; i < rest.length; i++) { const r = rest[i], same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5; const a = c[0], b = c.at(-1); if (same(b, r[0])) c = c.concat(r.slice(1)); else if (same(b, r.at(-1))) c = c.concat(r.slice(0, -1).reverse()); else if (same(a, r.at(-1))) c = r.slice(0, -1).concat(c); else if (same(a, r[0])) c = r.slice(1).reverse().concat(c); else continue; rest.splice(i, 1); go = true; break; } } chains.push(c); }
  const half = /^\d/.test(name) ? 6.1 : /WOODHAVEN|LAKE FOREST|GLENHAVEN/.test(name) ? 4.6 : 5.4;
  for (const c of chains) { const pts = []; for (let i = 1; i < c.length; i++) { const [a, b] = [c[i - 1], c[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 3)); for (let k = i > 1 ? 1 : 0; k <= m; k++) pts.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); }
    let run = []; const end = () => { const near = run.map(p => p[2]); if (run.length >= 5 && Math.min(...near) < 90) roads.push({name: full[name], half, p: run.flatMap(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10])}); run = []; };
    for (const [x, z] of pts) { const [d, s] = hill(x, z) < 200 ? onLine(x, z) : [999, 0], [a, dd] = toAD([x, z]); if (d < 4.2 || d > REACH || a > -1724 && dd > -152) end(); else run.push([x, z, d, s]); } end(); } }
console.log(roads.length, 'streets beside the ride:', roads.map(r => r.name + ' ' + r.p.length * 1.5).join(', '));
const names = [...new Set([...roads.map(r => r.name), 'LAWTON ST', 'WARREN DR', 'CHRISTOPHER DR', 'CRESTMONT DR', 'CLARENDON AVE', 'DELLBROOK AVE', 'LA AVANZADA ST', 'OAKHURST LN'])]; console.log(names.join(', '));
writePack('upper.bin', {count: from.length / 2, roads, names, b: Int16Array.from(out), from: Int32Array.from(from)}, {from: 2});
