// Which functions take the script's time?  node tools/prof.mjs [--seconds 5] '{"place":"park","at":2170}'
import {withGame} from './game-page.mjs';
import {ride} from './fps.mjs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, seconds = +opt('seconds', 5), query = opt('query', 'manual&whole');
await withGame({query, width: 1440, height: 810, dpr: 1, plain: true, alone: true}, async page => {
  const c = await page.context().newCDPSession(page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', {interval: 200});
  for (const a of args) {
    await ride(page, JSON.parse(a), 1); await c.send('Profiler.start'); const r = await ride(page, {}, seconds), {profile: p} = await c.send('Profiler.stop'), self = new Map(), all = new Map(), by = new Map(p.nodes.map(n => [n.id, n])), up = new Map(); for (const n of p.nodes) for (const k of n.children ?? []) up.set(k, n.id);
    const name = n => n.callFrame.functionName || '(' + n.callFrame.lineNumber + ')', total = p.samples.length; p.samples.forEach(id => { const n = by.get(id); self.set(name(n), (self.get(name(n)) ?? 0) + 1); const seen = new Set(); for (let k = id; k; k = up.get(k)) { const q = name(by.get(k)); if (!seen.has(q)) { seen.add(q); all.set(q, (all.get(q) ?? 0) + 1); } } });
    const ms = v => (v / total * (p.endTime - p.startTime) / 1000 / r.of).toFixed(2).padStart(7), top = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => ms(v) + ' ' + k.slice(0, 34)); const A = top(self, 26), B = top(all, 52).filter(l => !/root|program|idle|garbage/.test(l) || /garbage/.test(l));
    console.log('\n' + a, 'script', r.js50, 'ms a picture,', r.draws, 'draws\n  ms alone' + ' '.repeat(38) + 'ms with everything it calls'); for (let i = 0; i < B.length; i++) console.log('  ' + (A[i] ?? '').padEnd(46), B[i] ?? '');
  }
});
