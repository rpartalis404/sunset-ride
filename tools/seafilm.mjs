// Contact sheets of the sea ride:  node tools/seafilm.mjs shots/sea/x '{"hour":5,"fog":0}' 2,8,20,...      seconds of the ride, hands off (or --keys '{"sink":true}')
// The rules run blind up to each moment; then a few pictures are drawn so that everything that travels has settled.
import {writeFile} from 'node:fs/promises';
import {withGame, ROOT} from './game-page.mjs';
import {sheet, snap} from './sheet.mjs';
import {join} from 'node:path';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, keys = JSON.parse(opt('keys', '{}')), cols = +opt('cols', 3), width = +opt('width', 640), size = opt('size', '1280x720').split('x').map(Number), at = +opt('at', 0), view = opt('view', ''), player = opt('player', 'nobody'), seed = +opt('seed', 3), single = args.includes('--single') && args.splice(args.indexOf('--single'), 1);
const [out, set, times] = args, list = times.split(',').map(Number);
await withGame({query: 'manual&place=sea', width: size[0], height: size[1]}, async page => {
  await page.evaluate(async ([s, at, player, seed]) => { await window.__game.set({...s, player, seed}); window.__game.begin(at); window.__game.ride.go0 = true; }, [JSON.parse(set), at, player, seed]); const L = [];
  for (const t of list) {
    const said = await page.evaluate(async ([t, keys, view]) => { const g = window.__game, r = g.ride; if (Object.keys(keys).length) g.state.driver = () => keys; g.state.blind = true; while (r.t < t - .1 && !r.ended) g.frame(1 / 60); g.state.blind = false; if (view) g.state.cam = null; for (let i = 0; i < 6; i++) { g.frame(1 / 60); await new Promise(q => requestAnimationFrame(q)); } return `${r.t.toFixed(1)} s ${r.part} ${r.mode} n${r.n} ${r.doing ?? ''} hour ${g.picture.hour.toFixed(1)}`; }, [t, keys, view]);
    const jpg = await snap(page, 90); L.push({label: said, jpg}); if (single) await writeFile(join(ROOT, `${out}-${t}.jpg`), jpg);
  }
  await sheet(page, L, join(ROOT, out + '.jpg'), {cols, width}); console.log(L.map(l => l.label).join('\n')); if (page.errors.length) console.log(page.errors.length, 'errors');
});
