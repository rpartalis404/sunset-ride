// The breaks on the log without a browser: the real pose, the real things, a plain log. Called by  node tools/strips.mjs --seat drink smoke snack
//   [--kit skate|bike|surf] [--view front,right,behind,close,hands] [--from s] [--to s] [--n 12] [--cols 6] [--width 360] [--at t1,t2,...] [--one name] [--black] [--place: the game tells where the wood is]
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, has = n => { const i = args.indexOf('--' + n); return i >= 0 && !!args.splice(i, 1); };
has('seat'); const ROOT = fileURLToPath(new URL('../..', import.meta.url)).replace(/\/$/, ''), OUT = join(ROOT, opt('dir', 'shots/rider')); mkdirSync(OUT, {recursive: true});
const THREE = await import('three/webgpu'), {Raster, drawMesh, drawSand, drawLog, sheetOf} = await import('./sketch.mjs'), {PLAN} = await import('./treats.js'), {sit, as} = await import('./cases.mjs'), {woodOf} = await import('./log.js');
const kit = opt('kit', 'skate'), views = opt('view', 'behind,front').split(','), W = +opt('width', 360), H = +opt('height', W), n = +opt('n', 12), cols = +opt('cols', 6), one = opt('one', ''), black = has('black'), at = opt('at', ''), from = +opt('from', .2), to = opt('to', '');
/** where a camera stands and looks, from the seat: x left, y up, z ahead */
const EYES = {front: [[.35, 1.15, 2.1], [0, .72, -.2], 34], right: [[-2.2, 1.05, .1], [0, .72, -.2], 34], left: [[2.2, 1.05, .1], [0, .72, -.2], 34], behind: [[-1.15, 1.42, -3.9], [-.1, .75, -.2], 26], ending: [[-1.10, 1.45, -3.9], [0, .95, 1.5], 47], close: [[-.62, 1.32, .72], [-.02, 1.08, -.14], 30], face: [[-.16, 1.18, .75], [0, 1.10, -.10], 26], hands: [[-.30, 1.02, 1.0], [-.02, .84, -.05], 30], over: [[-.75, 1.75, -.7], [-.08, .80, .02], 34], side: [[-.95, 1.12, -.10], [-.02, 1.0, -.10], 34]};
const seatOf = async kind => { const body = kind === 'skate' ? new (await import('./body.js')).Body() : kind === 'bike' ? new (await import('./body-bike.js')).BikeBody() : new (await import('./body-surf.js')).SurfBody(); return as(body); };
{
  const body = await seatOf(kit), names = args.length ? args : ['drink', 'smoke', 'snack'], lines = [];
  for (const name of names) {
    const o = sit(body, {place: !has('noplace'), name: kit === 'bike' ? 'tower' : 'log'}).until(1.2), rows = views.map(() => []); body.treat(name); o.step(); const long = PLAN[name].long, times = at ? at.split(',').map(Number) : Array.from({length: n}, (_, i) => from + (to ? +to - from : long - from) * i / (n - 1)); let g = 0; while (!body.treating && g++ < 200) o.step();
    for (const t of times) {
      while (body.treating && body.treating.t < t - 1e-6) o.step(); const T = body.treating, root = body.root.clone().premultiply(body.group.matrix);
      views.forEach((v, j) => { const [e, l, fov] = EYES[v], cam = new THREE.PerspectiveCamera(fov, W / H, .02, 60); cam.position.set(...e).applyMatrix4(root); cam.lookAt(new THREE.Vector3(...l).applyMatrix4(root)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const r = new Raster(W, H); r.begin(cam, black ? [[1, 1, 1], [1, 1, 1]] : [[.42, .40, .58], [.85, .55, .38]]); drawSand(r, () => 0, 0, 0, {flat: black ? [.82, .82, .82] : null}); const p = new THREE.Vector3(0, o.log.seat + woodOf(o.log).seat, -.42).applyMatrix4(root); drawLog(r, {x: p.x, y: p.y, z: p.z, th: 0}, {flat: black ? [.55, .55, .55] : null}); for (const m of [body.board.mesh, body.rider.mesh]) drawMesh(r, m, new THREE.Matrix4().multiplyMatrices(body.group.matrix, m.matrix), {flat: black ? [0, 0, 0] : null, sun: [-.45, .55, -.70]}); rows[j].push({rgb: r.out(), label: `${T ? T.what + ' ' + T.t.toFixed(2) : 'over'}`, ink: black ? [90, 90, 90] : [255, 255, 255]}); });
    }
    const pics = rows.flat(); if (one) lines.push(...pics); else { sheetOf(join(OUT, 'seat-' + name + '.png'), pics, W, H, Math.min(times.length, cols), 3); console.log('seat-' + name + '.png'); }
  }
  if (one) { sheetOf(join(OUT, one + '.png'), lines, W, H, cols, 3); console.log(one + '.png'); }
}
