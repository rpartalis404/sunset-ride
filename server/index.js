// THE GAME'S OWN LITTLE SERVER (a Cloudflare Worker). The files of the game are handed out without it, so the game runs on even when this one rests; it only answers below /api/. It counts how people play and keeps the shared list of high scores. Everything lies in one object with a small database of its own (ledger.js); there is nothing to set up.
import {DurableObject} from 'cloudflare:workers';
import {Ledger} from './ledger.js';
export class Book extends DurableObject {
  constructor(ctx, env) { super(ctx, env); const sql = ctx.storage.sql; this.l = new Ledger((q, ...v) => sql.exec(q, ...v).toArray()); }
  ask(what, ...more) { return this.l[what](...more); }
}
const answer = (o, status = 200, more = {}) => new Response(o === null ? null : JSON.stringify(o), {status, headers: {...(o === null ? {} : {'Content-Type': 'application/json; charset=utf-8'}), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...more}});
const keyIn = request => /(?:^|;\s*)key=([0-9a-f]{64})/.exec(request.headers.get('Cookie') ?? '')?.[1] ?? '', cookie = (key, seconds) => ({'Set-Cookie': `key=${key}; Path=/api/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`});
async function api(request, env, url) {
  const book = env.BOOK.get(env.BOOK.idFromName('the book'), {locationHint: 'wnam'}), who = request.headers.get('CF-Connecting-IP') ?? '', what = `${request.method} ${url.pathname.slice(5)}`; let o = {};
  if (request.method === 'POST') { const from = request.headers.get('Origin'); if (from && from !== url.origin) return answer({no: 'elsewhere'}, 403); const text = await request.text(); if (text.length > 4000) return answer({no: 'long'}, 413); try { o = JSON.parse(text || '{}') ?? {}; } catch { return answer({no: 'words'}, 400); } }
  switch (what) {
    case 'POST play': return answer(null, await book.ask('play', o, who));
    case 'GET scores': { const q = url.searchParams; return answer(await book.ask('scores', {board: +q.get('board'), wave: +q.get('wave'), bike: +q.get('bike'), test: q.has('test')})); }
    case 'POST scores': return answer(await book.ask('enter', o, who));
    case 'POST scores/leave': return answer(await book.ask('leave', o));
    // from here on only for the owner: the page numbers.html
    case 'GET owner': return answer({is: await book.ask('door', keyIn(request))});
    case 'POST owner': { const r = await book.ask('unlock', o.password, who); return r.key ? answer({is: 'open'}, 200, cookie(r.key, 90 * 86400)) : answer(r); }
    case 'POST owner/leave': await book.ask('lock', keyIn(request)); return answer({is: 'locked'}, 200, cookie('', 0));
    case 'GET numbers': case 'POST numbers/remove': if (await book.ask('door', keyIn(request)) !== 'open') return answer({no: 'locked'}, 401); return answer(request.method === 'GET' ? await book.ask('numbers', +(url.searchParams.get('days') ?? 7)) : {names: await book.ask('remove', o.id)});
  }
  return answer({no: 'nothing here'}, 404);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url); if (!url.pathname.startsWith('/api/')) return new Response('Nothing here.', {status: 404, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
    try { return await api(request, env, url); } catch (e) { console.error(e); return answer({no: 'broken'}, 503); }   // (the allowance of the day is used up, or something broke: the game goes on without)
  },
};
