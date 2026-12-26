// Where does the drawing time go?  node tools/gpu.mjs [--size 1440x810] [--dpr 1] [--query manual] '{"place":"park","at":2200}' ['{...}' ...]
// Draws each place whole, then without each group of meshes (by name), and prints what every group costs.
import {withGame} from './game-page.mjs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const [width, height] = opt('size', '1440x810').split('x').map(Number), query = opt('query', 'manual&whole'), dpr = +opt('dpr', 1), n = +opt('n', 24), only = opt('only', '');
await withGame({query, width, height, dpr, alone: true}, async page => {
  for (const a of args) {
    await page.evaluate(s => window.__game.set(s), JSON.parse(a)); console.log('\n' + a);
    const r = await page.evaluate(async ({n, only}) => {
      const g = window.__game, P = g.picture, groups = new Map(), out = [], tri = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.geometry.isInstancedBufferGeometry ? o.geometry.instanceCount : o.isInstancedMesh ? o.count : 1);
      const time = async () => { const a = await P.gpu(k => g.draw(2 + k * .05), n); return a; };
      g.draw(2); g.scene.traverse(o => { if (o.isMesh && o.visible) { let v = true; o.traverseAncestors(p => { if (!p.visible) v = false; }); if (!v) return; const k = o.name || '?'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } });
      const whole = await time(); out.push(['ALL', whole.median, whole.triangles, whole.draws, whole.size]);
      for (const [k, l] of groups) { if (only && !k.includes(only)) continue; const t = Math.round(l.reduce((s, o) => s + tri(o), 0)), was = l.map(o => [o.userData.off, o.visible]); l.forEach(o => { o.userData.off = true; o.visible = false; }); const a = await time(); out.push([k, +(whole.median - a.median).toFixed(2), t, l.length, 'shadow ' + l.filter(o => o.castShadow).length]); l.forEach((o, i) => { o.userData.off = was[i][0]; o.visible = was[i][1]; }); }
      const sun = P.sun; if (sun) { sun.shadow.autoUpdate = false; const a = await time(); out.push(['the sun\'s shadow map', +(whole.median - a.median).toFixed(2), 0, 0, '']); sun.shadow.autoUpdate = true; }
      const again = await time(); out.push(['ALL again', again.median, again.triangles, again.draws, again.size]); return out;
    }, {n, only});
    for (const l of [r[0], ...r.slice(1, -1).sort((a, b) => b[1] - a[1]), r.at(-1)]) console.log(String(l[1]).padStart(8) + ' ms ', l[0].padEnd(26), String(l[2]).padStart(9), 'triangles', String(l[3]).padStart(5), 'meshes ', l[4]);
  }
  if (page.errors.length) console.log(page.errors.slice(0, 4));
});
