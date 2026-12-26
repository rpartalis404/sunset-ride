// THE FIXED VIEWS (eight from the plan, two of the longer park ride), under the sunset and in the fog, as the game itself shows them: its own camera, after riding up to the spot. Into proof/views/.
//   node tools/views.mjs [--only stairs,log] [--out proof/views] [--size 1600x900]        a sheet of all of them: proof/views/all.jpg
import {writeFile, mkdir} from 'node:fs/promises';
import {withGame, ROOT} from './game-page.mjs';
import {sheet} from './sheet.mjs';
const arg = (name, or) => { const i = process.argv.indexOf('--' + name); return i < 0 ? or : process.argv[i + 1]; };
const out = arg('out', 'proof/views'), only = arg('only', '').split(',').filter(Boolean), [width, height] = arg('size', '1600x900').split('x').map(Number), DIR = out[0] === '/' ? out : `${ROOT}/${out}`;
// name, evening (0 Monday … 4 Friday), what is seen, and how to get there. place, from, v: where the ride begins; until: looked at in the page after every step of 1/60 s
const VIEWS = [
  {name: '1-title', day: 2, words: 'Start screen'},
  {name: '2-long-stairs', day: 0, words: 'The long stairs', place: 'street', from: 1318, v: 11, until: 'g.ride.s > 1372'},
  {name: '3-34th-avenue', day: 2, words: 'Kirkham at 34th Avenue', place: 'street', from: 4400, v: 12, until: 'g.ride.s > 4458'},
  {name: '4-judah', day: 4, words: 'Judah, the N beside you', place: 'street', from: 5560, v: 11, until: 'g.ride.s > 5668'},
  {name: '5-log', day: 2, words: 'The log', place: 'street', from: 6205, v: 9, until: 'g.ending.on && g.ending.t > 13'},
  {name: '6-long-woods', day: 0, words: 'The long woods', place: 'park', from: 2560, v: 10, until: 'g.report().s < 2500'},
  {name: '7-wave', day: 2, words: 'On the wave', place: 'sea', from: 0, until: 'g.ride.part === "wave" && g.ride.n >= 1 && g.ride.pt > 7.5'},
  {name: '8-inside-the-wave', day: 4, words: 'Inside the wave', place: 'sea', from: 0, until: '(globalThis.inside = g.ride.part === "wave" && g.ride.hollow ? (globalThis.inside ?? 0) + 1 : 0) > 105'},
  {name: '9-plaza', day: 0, words: 'The plaza between the museums', place: 'east', from: 640, v: 10, until: 'g.ride.s > 742'},
  {name: '10-concert', day: 2, words: 'The concert at Kezar', place: 'east', from: 2640, v: 10, until: 'g.ending.on && g.ending.t > 15'}];
await mkdir(DIR, {recursive: true}); const all = [];
await withGame({query: 'manual&title&keep&fresh', width, height, dpr: 1}, async page => {
  page.setDefaultTimeout(0); await page.evaluate(() => { document.getElementById('still')?.remove(); window.tick = () => new Promise(r => requestAnimationFrame(r)); });
  for (const fog of [0, 1]) for (const v of VIEWS) {
    if (only.length && !only.some(o => v.name.includes(o))) continue;
    const got = await page.evaluate(async ({v, fog}) => {
      const g = window.__game, words = document.getElementById('words'); g.memory.sky = fog ? 'fog' : 'sunset'; g.set({day: v.day, fog, cam: null, view: null, player: 'nobody', hour: null}); g.state.fogGoal = fog;
      if (!v.place) { words.style.visibility = ''; g.openTitle(0); g.set({day: v.day, fog}); g.state.fogGoal = fog; for (let i = 0; i < 150; i++) { g.frame(1 / 60); if (i > 110) await tick(); } return 'title'; }
      words.style.visibility = 'hidden'; g.start.close(); g.title.on = false; g.set({place: v.place, at: v.from, ...(v.v ? {v: v.v} : {})}); g.state.fogGoal = fog; if (v.place === 'sea') { g.begin(0); g.ride.waits = false; g.ride.go0 = true; } const there = new Function('g', `return ${v.until}`); let n = 0; g.state.blind = true; while (!there(g) && n++ < 60 * 260) { const draw = v.place === 'sea' && n % 40 === 0; g.state.blind = !draw;   /* the water needs a picture about once a second, or its light grows stale (a cream-colored wave) */ g.frame(1 / 60); if (draw || n % 400 === 0) await tick(); }
      g.state.blind = false; for (let i = 0; i < 3; i++) { g.frame(1e-6); await tick(); } return `${v.place} ${g.report().s.toFixed(0)} m, sun ${g.picture.hour.toFixed(1)}, ${(g.picture.stats.triangles / 1e6).toFixed(2)} M triangles${n > 60 * 259 ? ' NOT REACHED' : ''}`;
    }, {v, fog}); await page.waitForTimeout(v.place ? 60 : 700); const jpg = await page.screenshot({type: 'jpeg', quality: 93}); await writeFile(`${DIR}/${v.name}-${fog ? 'fog' : 'sunset'}.jpg`, jpg); all.push({label: `${v.words}, ${fog ? 'fog' : 'sunset'}`, jpg}); console.log(v.name, fog ? 'fog' : 'sunset', got);
  }
  if (!only.length) await sheet(page, all, `${DIR}/all.jpg`, {cols: 4, width: 640}); else await sheet(page, all, `${DIR}/some.jpg`, {cols: Math.min(4, all.length), width: 640}); console.log('page errors', page.errors.filter(e => !/404/.test(e)).slice(0, 4));
});
