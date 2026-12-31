// BUILDS THE STREET BESIDE THE PAGE: reads the baked files, puts houses, furniture and the sheets of ground together and hands them over piece by piece as typed arrays.
import {load} from '../shared/pack.js';
import {W, westOf} from '../shared/frame.js';
import {makeStreet, JUDAH} from '../world/land.js';
import {makeShore} from '../shore/ground.js';
import {shoreSheets} from '../shore/sheets.js';
import {parkCourse} from '../rules/park.js';
import {parkRegion} from '../world/region.js';
import {readLots} from './lots.js';
import {skateCourse} from '../rules/course.js';
import {Kit, Nowhere, lite} from '../shared/kit.js';
import {buildHouses, EAST, WEST} from './houses.js';
import {furnish, streetNames} from './furniture.js';
import {yards} from './yards.js';
import {streetSheets} from './surface.js';
import {judahStreet, elsewhere} from '../judah/street.js';
import {buildUpper} from './hillhouses.js';
import {hillOwns} from '../world/upper.js';
import {buildSteps} from './steps.js';
const F32 = a => Float32Array.from(a), cards = V => ({p: F32(V.p), n: F32(V.n), u: F32(V.u), i: Uint32Array.from(V.i)}), moved = o => { const L = []; const walk = v => { if (v && v.buffer) L.push(v.buffer); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(o); return [...new Set(L)]; }, send = o => postMessage(o, moved(o));
// light: the light version (shared/kit.js: lite). only: 'sea' or 'park' want nothing but what one sees from the beach, the dune and the first meters of the park: the last blocks before the ocean, no hill, no yards
const LAST = 1250;
const build = async ({data: {bake, range = [EAST, WEST], only = null, light = false}}) => {
  const took = [], t0 = performance.now(), step = n => took.push(n + ' ' + Math.round(performance.now() - t0)); lite.on = light; const end = only === 'sea' || only === 'park', none = end ? new Nowhere() : null; if (end) range = [LAST, WEST];
  const [T, L, HILL, SHORE, PARK, UPPER] = await Promise.all(['street', 'lines', 'hill', 'shore', 'park', 'upper'].map(f => load(bake + f + '.bin'))), shore = makeShore(SHORE), land = makeStreet(T, shore), lots = readLots(T, land), course = skateCourse(L, land, lots, HILL, UPPER), names = streetNames(T, UPPER.names); step('files');
  const kits = new Map(), kitAt = (a, d) => { if (end && a < LAST - 20) return none; const k = (d > 104 ? 'J' : 'K') + Math.floor(a / 126); if (!kits.has(k)) kits.set(k, new Kit()); return kits.get(k); };
  const placed = buildHouses(land, lots, kitAt, range, lots, light ? elsewhere : null); step('houses'); const green = end ? [] : yards(land, lots, kitAt); step('yards'); let {lamps, wires} = furnish(land, T, placed, course, kitAt, names); step('furniture'); judahStreet({land, T, placed, course, kitAt, lamps, wires, from: end ? LAST - 20 : -1e9});
  if (end) { const {hang} = lamps; lamps = lamps.filter(l => l.a > LAST); lamps.hang = hang; wires = wires.filter(l => westOf(l[0][0], l[0][2]) > LAST); }
  const kitOf = k => { if (!kits.has(k)) kits.set(k, new Kit()); return kits.get(k); }, high = end ? [] : buildUpper(course.upper, course.hill, course, s => kitOf('U' + Math.max(0, Math.floor(s / 126))), names).lamps; if (!end) high.push(...buildSteps(course, kitOf, T.trees.map(([a, d]) => W(a, d, 0))));
  step('judah and hill'); const all = {halo: {p: [], u: [], m: [], on: [], i: []}, glow: {p: [], u: [], i: []}, card: {p: [], n: [], u: [], i: []}, sign: {p: [], n: [], u: [], i: []}}, join = (A, B) => { const k = A.p.length / 3; for (const q in A) if (q !== 'i') for (const x of B[q]) A[q].push(x); for (const x of B.i) A.i.push(x + k); };
  for (const [key, K] of kits) { const big = K.pack(), bits = K.b?.pack() ?? null, mid = K.e?.pack() ?? null, small = K.d.pack(); join(all.halo, K.halo); join(all.glow, K.glow); join(all.card, K.card); join(all.sign, K.sign); send({what: 'kit', key, big, bits, mid, small}); kits.set(key, null); }
  send({what: 'light', halo: {p: F32(all.halo.p), u: F32(all.halo.u), m: F32(all.halo.m), on: F32(all.halo.on), i: Uint32Array.from(all.halo.i)}, glow: {p: F32(all.glow.p), u: F32(all.glow.u), i: Uint32Array.from(all.glow.i)}, card: cards(all.card), sign: cards(all.sign), lamps, wires, high});
  step('packed'); const onHill = (a, d) => { const [x, , z] = W(a, d, 0); return hillOwns(course.hill, a, d, x, z); };
  for (const s of streetSheets(land, Math.max(land.a0 + 2, range[0]), Math.min(1541, range[1]), 126, onHill)) send({what: 'sheet', ...s});
  step('sheets'); const park = parkCourse(L); parkRegion(PARK, park, shore); for (const s of shoreSheets(land, shore, park)) send({what: 'shore', ...s});
  step('shore'); send({what: 'done', took, green, placed: placed.map(p => ({m: p.m, n2: p.n2, w: p.w, gy: p.gy, seed: p.seed, g: p.g, side: p.side, ax: p.ax, street: p.street, shop: p.shop, lo: p.lo, hi: p.hi, roof: p.roof}))});
};
onmessage = job => build(job).catch(e => postMessage({what: 'failed', why: String(e?.message ?? e), gone: !!e?.gone}));   // what goes wrong in here nobody would hear of otherwise, and the page would wait
