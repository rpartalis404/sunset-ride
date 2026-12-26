// WHAT CAN BE SEEN FROM WHERE:  node tools/bake-seen.mjs [--from 0 --to 400 --place street --dry]
// The real game, hidden: from every 12 m of the skate line and the bike line it looks in all six directions from six places (six meters to the left, on the line, six to the right; low and high) and lets
// the graphics chip count which meshes show a pixel. Houses, ground and roads hide what lies behind them; leaves, wires, cars and people never do. The result is public/bake/seen.bin, read by src/world/seen.js.
// Run it again after houses, walls or ground have changed. What it does not know is simply always drawn.
import {withGame} from './game-page.mjs';
import {writePack} from './pack.mjs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, dry = args.includes('--dry'), only = opt('place', ''), A = +opt('from', 0), B = +opt('to', 1e9), STEP = 12, t0 = Date.now();
await withGame({query: 'manual&noseen&sea', width: 640, height: 360}, async page => {
  page.setDefaultTimeout(0); const keys = await page.evaluate(() => {
    const g = window.__game, T = g.THREE; g.set({place: 'street', at: 3000}); g.frame(1 / 60);   // on the title the camera is far away, and from there the houses and roads of the Sunset are plain boxes (userData.off): they must stand before the list is made
    const r = g.picture.renderer, solids = g.picture.solids, hides = /^(houses|buildings|east (buildings|floor|trail)|trail$|beach$|street$|woods floor|hill road|hill floor|side streets|seawall|Beach Chalet$|highway bank$|highway bridge$|knoll of the waterfall$|rocks of the small waterfall$)/;
    const known = solids.map((o, i) => i).filter(i => !solids[i].userData.moves && !solids[i].userData.off && !g.picture.halos.includes(solids[i])), others = []; g.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !solids.includes(o)) others.push(o); });
    const land = others.find(o => o.name === 'far land'), wall = new T.MeshBasicNodeMaterial({fog: false, colorWrite: false}), probe = new T.MeshBasicNodeMaterial({fog: false, colorWrite: false, depthWrite: false, side: T.DoubleSide}), eye = new T.PerspectiveCamera(90, 1, .3, 90000), target = new T.RenderTarget(400, 400);
    const dot = new T.Mesh(new T.PlaneGeometry(.01, .01), wall); dot.frustumCulled = false; dot.occlusionTest = true; dot.visible = false; g.scene.add(dot);   // three.js hands out the counts one picture late: a second picture with nothing but this dot fetches them
    const F = new T.Frustum(), m4 = new T.Matrix4(), looks = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]], P = {}, to = new T.Vector3(), b = r.backend, plain = b.resolveOccludedAsync.bind(b); let answer = null; b.resolveOccludedAsync = async rc => { const own = b.getOcclusionData(rc), had = !!own.currentOcclusionQueryObjects, ok = answer; await plain(rc); if (had && ok) ok(own.occluded); };
    window.__look = async (name, s) => {
      const c = g.places[name].course, line = name === 'sea' ? g.seaLine : null, w = {x: 0, z: 0, th: 0}, seen = new Uint8Array(solids.length), was = others.map(o => o.visible); for (const o of others) o.visible = o === land; r.autoClear = true; const before = solids.map(o => [o.visible, o.layers.mask]);
      const all = []; for (const d of line ? line.sides(s) : [0, -6, 6]) for (const h of line ? line.high : [1.5, 3.6]) all.push([d, h]);
      for (const [d, h] of all) {
        (line ?? c.way).point(s, d, w); const y = (line ? Math.max(c.base(), c.sand(w.x, w.z)) : c.base(w.x, w.z, s) + c.rise(w.x, w.z, s)) + h; if (!Number.isFinite(y)) continue; eye.position.set(w.x, y, w.z);
        const near = known.filter(i => { const o = solids[i], u = o.userData, q = Math.max(0, to.copy(u.ball.center).distanceTo(eye.position) - u.ball.radius); return (!u.max || q < u.max) && (!u.min || q >= u.min); }), mine = new Set(near);
        for (let f = 0; f < 6; f++) {
          eye.up.set(0, f > 3 ? 0 : 1, f > 3 ? 1 : 0); eye.lookAt(to.set(...looks[f]).add(eye.position)); eye.updateMatrixWorld(); eye.updateProjectionMatrix(); F.setFromProjectionMatrix(m4.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse), T.WebGPUCoordinateSystem, eye.reversedDepth); const asked = near.filter(i => !seen[i] && (!solids[i].frustumCulled || F.intersectsObject(solids[i]))); if (!asked.length) continue;
          for (let i = 0; i < solids.length; i++) { solids[i].visible = mine.has(i) && hides.test(solids[i].name); solids[i].layers.mask = 1; solids[i].occlusionTest = false; } land.visible = true; land.layers.mask |= 1;
          r.setRenderTarget(target); r.autoClear = true; g.scene.overrideMaterial = wall; r.render(g.scene, eye);
          const n = asked.length; for (let i = 0; i < solids.length; i++) solids[i].visible = solids[i].occlusionTest = false; for (const i of asked) solids[i].visible = solids[i].occlusionTest = true; land.visible = false;
          const had = seen.reduce((a, v) => a + v, 0); r.autoClear = false; g.scene.overrideMaterial = probe; r.info.reset(); answer = null; r.render(g.scene, eye); const drawn = r.info.render.drawCalls; for (const i of near) solids[i].visible = false; dot.visible = true; const back = new Promise(ok => { answer = ok; setTimeout(() => ok(null), 600); }); r.render(g.scene, eye); dot.visible = false; const hid = drawn ? await back : null; answer = null;
          if (hid) { for (const i of asked) if (!hid.has(solids[i])) seen[i] = 1; }
          else if (drawn) { P.lost = (P.lost ?? 0) + 1; if ((P.again = (P.again ?? 0) + 1) < 4) f--; continue; } P.again = 0; (window.__log ??= []).push(`d ${d} h ${h} y ${y.toFixed(1)} face ${f}: ${n} asked, ${drawn} drawn, +${seen.reduce((a, v) => a + v, 0) - had}`);
        }
      }
      r.setRenderTarget(null); r.autoClear = true; g.scene.overrideMaterial = null; others.forEach((o, i) => { o.visible = was[i]; }); solids.forEach((o, i) => { [o.visible, o.layers.mask] = before[i]; o.occlusionTest = false; });
      const bits = new Uint8Array(Math.ceil(known.length / 8)); let n = 0; known.forEach((i, j) => { if (seen[i]) { bits[j >> 3] |= 1 << (j & 7); n++; } }); window.__seen = known.filter(i => seen[i]).map(i => solids[i].name); return [Array.from(bits), n, P.lost ?? 0];
    };
    return known.map(i => g.keyOf(solids[i]));
  });
  const wide = Math.ceil(keys.length / 8), out = {step: STEP, keys: Uint32Array.from(keys)}; console.log(keys.length, 'meshes in the table');
  for (const place of ['street', 'park', 'sea', 'east']) {
    if (only && only !== place) continue; const end = await page.evaluate(p => (p === 'sea' ? window.__game.seaLine : window.__game.places[p].course).end, place), n = Math.ceil(end / STEP) + 1, raw = []; let said = Date.now();
    for (let k = 0; k < n; k++) { const s = Math.min(end - 1, k * STEP); if (s < A || s > B) { raw.push(new Array(wide).fill(255)); continue; } const [bits, many, lost] = await page.evaluate(([p, s]) => window.__look(p, s), [place, s]); raw.push(bits); if (dry || Date.now() - said > 10000) { said = Date.now(); console.log(place, s, 'm:', many, 'of', keys.length, 'seen', lost ? 'lost ' + lost : '', ((Date.now() - t0) / 1000).toFixed(0) + ' s');  if (dry) console.log((await page.evaluate(() => window.__log.splice(0))).join('\n')); if (dry) console.log(await page.evaluate(() => { const m = new Map(); for (const n of window.__seen) { const k = n.replace(/[-A-Z]?-?\d+/g, '#'); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].map(([k, v]) => v + ' ' + k).join(', '); })); } }
    const rows = new Uint8Array(n * wide); for (let k = 0; k < n; k++) for (const j of [k - 1, k, k + 1]) { const l = raw[j]; if (l) for (let i = 0; i < wide; i++) rows[k * wide + i] |= l[i]; } out[place] = rows;   // a place also counts what its two neighbors see
  }
  if (!dry) writePack('seen.bin', out, {}); console.log(page.errors.slice(0, 3), ((Date.now() - t0) / 1000).toFixed(0) + ' s');
});
