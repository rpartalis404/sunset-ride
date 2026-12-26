// Downloads every public map record the game needs into data/raw/ (about 120 MB, one to three minutes). No accounts, keys or packages.
//   node reference/fetch-map.mjs [folder, default data/raw] [--fresh]
// Safe to run again: files that are already there and pass their check are kept. Retries, then falls back to a second source.
import {mkdir, writeFile, readFile} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const args = process.argv.slice(2), FRESH = args.includes('--fresh'), HERE = dirname(fileURLToPath(import.meta.url)), OUT = args.find(a => !a.startsWith('--')) ?? join(process.cwd(), 'data/raw');
const S = 37.733, N = 37.785, W = -122.520, E = -122.445;                      // the whole west side
const UTM = {x0: 542300, y0: 4176300, x1: 548876, y1: 4182108};                // same box in EPSG:32610, meters
const wait = ms => new Promise(r => setTimeout(r, ms)), q = o => new URLSearchParams(o).toString();

async function get(url, {body, seconds = 60, tries = 4} = {}) {
  let last;
  for (let k = 0; k < tries; k++) {
    try {
      const r = await fetch(url, {method: body ? 'POST' : 'GET', body, headers: {'user-agent': 'open-data-fetch/1.0', ...(body && {'content-type': 'application/x-www-form-urlencoded'})}, signal: AbortSignal.timeout(seconds * 1000)});
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { last = e; await wait(900 * 2 ** k + Math.random() * 400); }
  }
  throw last;
}
const isTiff = b => { if (b.toString('latin1', 0, 2) !== 'II') throw new Error('not a TIFF: ' + b.toString('utf8', 0, 90)); return `${(b.length / 1e6).toFixed(1)} MB`; };
const isPng = b => { if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG'); return `${b.length >> 10} kB`; };
const isJpg = b => { if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error('not a JPEG'); return `${(b.length / 1e6).toFixed(1)} MB`; };
const rows = (pick, atLeast) => b => { const d = JSON.parse(b), n = pick(d).length; if (d.remark) throw new Error('cut short: ' + d.remark); if (n < atLeast) throw new Error(`only ${n} rows`); return `${n} rows`; };  // OpenStreetMap servers put "remark" in an answer they had to cut short

/* ---- the list of files: name, check(buffer) => note, and one or more ways to get it ---- */
const jobs = [];
const SF = 'https://data.sf.gov/resource/';
const box = (f, s = S, n = N, w = W, e = E) => `within_box(${f},${n},${w},${s},${e})`;

// DataSF (public domain). Heights arrive as text. mblr minus its "SF" prefix is the assessor's parcel_number.
for (let k = 0; k < 3; k++) jobs.push({name: `buildings-${k}.geojson`, check: rows(d => d.features, k < 2 ? 20000 : 15000),
  ways: [() => get(SF + 'ynuv-fyni.geojson?' + q({$select: 'sf16_bldgid,mblr,shape,hgt_median_m,hgt_maxcm,gnd_min_m', $where: box('shape'), $order: 'sf16_bldgid', $limit: 20000, $offset: k * 20000}))]});
// Year built, stories and address for every parcel, in eight narrow bands because one big request takes too long.
for (let k = 0; k < 8; k++) { const w = W + (E - W) * k / 8, e = W + (E - W) * (k + 1) / 8;
  jobs.push({name: `houses-${k}.json`, check: rows(d => d, k ? 1000 : 1),
    ways: [() => get(SF + 'wv5m-vpq2.json?' + q({$select: 'parcel_number,property_location,year_property_built,number_of_stories,use_definition', $where: `closed_roll_year='2025' and ${box('the_geom', S, N, w.toFixed(6), e.toFixed(6))}`, $limit: 50000}), {seconds: 90})]}); }
jobs.push({name: 'trees.json', check: rows(d => d, 32000), ways: [() => get(SF + 'tkzw-k3nq.json?' + q({$select: 'treeid,species,latitude,longitude', $where: `latitude between ${S} and ${N} and longitude between ${W} and ${E}`, $limit: 50000}))]});
jobs.push({name: 'streets.json', check: rows(d => d, 3400), ways: [() => get(SF + '3psu-pn9h.json?' + q({$where: `active=true and ${box('line')}`, $limit: 5000}))]});

// What stands on the streets around the ride: signs with their words, lights, ramps, driveways, humps, bins (DataSF, public domain).
// This server refuses several questions at once (HTTP 428), so they go one at a time.
const near = f => box(f, 37.750, 37.768, -122.512, -122.450), RIDE = ['KIRKHAM ST', 'JUDAH ST', 'LAWTON ST', '43RD AVE', 'WARREN DR', 'CRESTMONT DR', 'CHRISTOPHER DR', 'CLARENDON AVE', 'DELLBROOK AVE', 'LOWER GREAT HWY', 'LA PLAYA'].map(n => `'${n}'`).join();
for (const [name, id, where, fields, atLeast] of [
  ['signs', 'm48z-6ji4', near('shape'), 'sign_code,legend,sign_size,sign_support,corner_side_facing,shape', 9000],
  ['stops', '4542-gpa3', near('shape'), 'street,x_street,st_facing,shape', 950],
  ['signals', 'ybh5-27n2', near('shape'), 'street1,street2,type,shape', 50],
  ['ramps', 'ch9w-7kih', near('location'), 'latitude,longitude,curbreturnloc,positiononreturn,crexist,detectablesurf', 3000],
  ['curbs', 'atn5-adnf', near('shape') + ` and street_name in (${RIDE})`, 'street_name,side_of_street,curb_start,curb_end,length_ft,cz_primary_curb_policy,num_spaces,shape', 2700],
  ['asphalt', '5aye-4rtt', near('line'), 'street_name,from_street,to_street,pci_score,line', 800],
  ['bikelanes', 'ygmz-vaxd', near('shape'), 'streetname,from_st,to_st,facility_t,buffered,shape', 200],
  ['muni', 'i28k-bkz6', `latitude between 37.750 and 37.768 and longitude between -122.512 and -122.450`, 'stopname,onstreet,atstreet,position,serviceplanningstoptype,shelter,latitude,longitude', 190],
  ['humps', 'abhw-ffzx', near('shape'), 'streetname,from_st,to_st,tc_measure,current_status,shape', 100],
  ['circles', 'bp3t-bd4t', near('shape'), 'streetname,from_st,tc_measure,current_status,shape', 20],
  ['crosswalks', 'g9zy-srvv', `latitude between 37.750 and 37.768 and longitude between -122.512 and -122.450`, 'streetname,cross_street,latitude,longitude', 450],
  ['racks', 'hn4j-6fx5', near('shape'), 'street,placement,racks,spaces,shape', 300],
  ['bins', '5buk-jp7b', near('point'), 'cantype,streetcorner,onstreet,fromstreet,latitude,longitude', 90],
]) jobs.push({name: `street-${name}.json`, single: true, soft: true, check: rows(d => d, atLeast), ways: [() => get(SF + id + '.json?' + q({$select: fields, $where: where, $limit: 50000}))]});

// OpenStreetMap (ODbL, needs "© OpenStreetMap contributors"). A copy from 24 December 2026 is packed beside this script, because the free
// servers are often full. --fresh asks them first. Ways come in four quarters, so one that crosses a border is in two files: de-duplicate by id.
// Sidewalks and crossings are left out: build those from the widths in map.md.
const copy = async name => Buffer.from(JSON.stringify(JSON.parse(gunzipSync(await readFile(join(HERE, 'osm-copy.json.gz'))))[name]));
const osm = (name, body, atLeast, b = [S, W, N, E]) => jobs.push({name, slow: true, check: rows(d => d.elements, atLeast),
  ways: [...(FRESH ? ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'] : []).map(u => () => get(u, {body: q({data: `[out:json][timeout:60][bbox:${b.join()}];(${body});out tags geom;`}), seconds: 70, tries: 1})), () => copy(name)]});
const cLat = (S + N) / 2, cLon = (W + E) / 2;
[[S, W, cLat, cLon], [S, cLon, cLat, E], [cLat, W, N, cLon], [cLat, cLon, N, E]].forEach((b, k) => osm(`osm-ways-${k}.json`, 'way["highway"]["footway"!~"sidewalk|crossing"];way["railway"~"^(light_rail|tram)$"];', 700, b));
osm('osm-land.json', 'way["natural"];relation["natural"~"wood|water|beach"];way["leisure"];relation["leisure"~"park|golf_course"];way["landuse"~"forest|grass|recreation_ground|meadow"];way["barrier"~"wall|retaining_wall|hedge|guard_rail"];way["man_made"];node["natural"="tree"];node["highway"~"crossing|traffic_signals|stop|street_lamp"];nwr["historic"];nwr["tourism"~"artwork|viewpoint|attraction"];', 2000);

// Height of the ground, USGS 3DEP (public domain; heights are NAVD88, where the average sea surface is 0.97, not 0), 32-bit float TIFF, uncompressed.
const dem = (x0, y0, x1, y1, m) => 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?' + q({bbox: [x0, y0, x1, y1].join(), bboxSR: 32610, imageSR: 32610, size: `${(x1 - x0) / m},${(y1 - y0) / m}`, format: 'tiff', pixelType: 'F32', interpolation: 'RSP_BilinearInterpolation', f: 'image'});
const mx = (UTM.x0 + UTM.x1) / 2, my = (UTM.y0 + UTM.y1) / 2;
[[UTM.x0, UTM.y0, mx, my], [mx, UTM.y0, UTM.x1, my], [UTM.x0, my, mx, UTM.y1], [mx, my, UTM.x1, UTM.y1]].forEach((b, k) => jobs.push({name: `ground-4m-${b.join('_')}.tif`, check: isTiff, soft: true, ways: [() => get(dem(...b, 4), {seconds: 40})]}));
// One-meter tiles, 256 m square, wherever the solved lines pass (names carry the lower left corner).
const utm = (lon, lat) => { const r = Math.PI / 180, a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), ep = e2 / (1 - e2), p = lat * r, l = (lon + 123) * r, s = Math.sin(p), c = Math.cos(p), t = Math.tan(p), n = a / Math.sqrt(1 - e2 * s * s), T = t * t, C = ep * c * c, A = l * c;
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - 35 * e2 ** 3 / 3072 * Math.sin(6 * p));
  return [.9996 * n * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120) + 500000, .9996 * (M + n * t * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720))]; };
const route = JSON.parse(await readFile(join(HERE, 'route.json'))), tiles = new Set();
for (const line of Object.values(route.lines)) for (const leg of line.legs) { const p = leg.points.map(c => utm(c[0], c[1]));
  for (let i = 0; i < p.length - 1; i++) { const d = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); for (let s = 0; s <= d; s += 20) for (const [ox, oy] of [[45, 45], [-45, 45], [45, -45], [-45, -45]]) { const x = p[i][0] + (p[i + 1][0] - p[i][0]) * s / (d || 1) + ox, y = p[i][1] + (p[i + 1][1] - p[i][1]) * s / (d || 1) + oy; tiles.add(`${Math.floor(x / 256) * 256}_${Math.floor(y / 256) * 256}`); } } }
for (const k of tiles) { const [x, y] = k.split('_').map(Number); jobs.push({name: `ground-1m-${k}.tif`, check: isTiff, soft: true, ways: [() => get(dem(x, y, x + 256, y + 256, 1), {seconds: 25, tries: 8})]}); }
// Backup heights from Amazon's open terrain tiles (web-mercator, 3.8 m per pixel): meters = R*256 + G + B/256 - 32768.
const tx = lon => Math.floor((lon + 180) / 360 * 32768), ty = lat => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 32768);
for (let x = tx(W); x <= tx(E); x++) for (let y = ty(N); y <= ty(S); y++) jobs.push({name: `backup-15-${x}-${y}.png`, check: isPng, ways: [() => get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/15/${x}/${y}.png`, {seconds: 20})]});
// Aerial photo, USGS NAIP (public domain), four quarters at 1.6 m per pixel: ground color for parks, dunes and yards.
[[UTM.x0, UTM.y0, mx, my], [mx, UTM.y0, UTM.x1, my], [UTM.x0, my, mx, UTM.y1], [mx, my, UTM.x1, UTM.y1]].forEach((b, k) => jobs.push({name: `aerial-${b.join('_')}.jpg`, check: isJpg, soft: true, ways: [() => get('https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?' + q({bbox: b.join(), bboxSR: 32610, imageSR: 32610, size: '2048,1808', format: 'jpg', f: 'image'}), {seconds: 60})]}));

/* ---- run them, six at a time (OpenStreetMap and the street records one at a time) ---- */
await mkdir(OUT, {recursive: true});
const t0 = Date.now(), done = {}, failed = [];
async function run(j) {
  const path = join(OUT, j.name);
  try { done[j.name] = j.check(await readFile(path)); return; } catch {}
  let err; for (const way of j.ways) try { const b = await way(), note = j.check(b); await writeFile(path, b); done[j.name] = note; if (!/^(ground-1m|backup)/.test(j.name)) console.log('ok  ', j.name, note); return; } catch (e) { err = e; }
  failed.push({name: j.name, soft: !!j.soft, error: String(err?.message ?? err).slice(0, 120)}); console.log('MISS', j.name, failed.at(-1).error);
}
const pool = async (list, n) => { const it = list.values(); await Promise.all(Array.from({length: n}, async () => { for (const j of it) await run(j); })); };
await Promise.all([pool(jobs.filter(j => !j.slow && !j.single), 6), pool(jobs.filter(j => j.slow), 1), pool(jobs.filter(j => j.single), 1)]);
await writeFile(join(OUT, 'manifest.json'), JSON.stringify({made: new Date().toISOString(), box: {S, N, W, E, utm: UTM}, done, failed}, null, 1));
const c = p => Object.keys(done).filter(n => n.startsWith(p)).length;
console.log(`\n${Object.keys(done).length} of ${jobs.length} files in ${((Date.now() - t0) / 1000).toFixed(0)} s. One-meter ground ${c('ground-1m')}/${tiles.size}, four-meter ground ${c('ground-4m')}/4, backup heights ${c('backup')}.`);
const hard = failed.filter(f => !f.soft); if (failed.length) console.log(hard.length ? 'Run again to fill the gaps.' : 'Only optional files are missing. Use the backup heights where a ground tile is absent.');
process.exit(hard.length ? 1 : 0);
