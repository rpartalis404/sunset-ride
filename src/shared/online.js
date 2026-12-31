// WHAT LEAVES THIS PAGE. Only at the public address, and only while the switch "Share rides and scores" is on. How a visit went: a random number that is gone with the tab, the name of the site somebody came from, what kind of device, how the start went, how long. How each ride went: which one, rider, sky, how far, how long, points. And a name for the list of high scores, when somebody types one. The other side is server/.
// At home (Play.command, localhost) nothing is sent, and everywhere the game runs just the same when nobody answers.  ?online=test: a test; the server keeps it apart and shows it to nobody else.
//   online.on     online.step(step, how, ms, err): how far the start is     online.look = () => ({secs, mark, points ...}): where the ride stands     online.begin({kind, who, sky, evening, begun})     online.end(done)     online.did('drink')
//   online.fresh: finished rides that have no name in the list yet, {board: {run, points}}     online.scores()  online.enter(name)  online.leave() -> promises; they never throw, but answer {no: why}
import {memory, remember} from '../game/memory.js';
import {TOUCH, BEFORE} from './decide.js';
const L = globalThis.location, Q = new URLSearchParams(L?.search ?? ''), TEST = Q.get('online') === 'test', HOME = /^(www\.)?sunsetride\.online$/.test(L?.hostname ?? '');
export const PUBLIC = TEST || HOME && !navigator.webdriver && !Q.has('manual');
const KEY = 'sunset.visit', PLAIN = {tips: true, names: true, score: true, calm: false, tap: false}, id = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
const kept = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } }, known = () => { try { return !!localStorage.getItem('sunset-ride'); } catch { return false; } };
const ua = globalThis.navigator?.userAgent ?? '', browser = /SamsungBrowser/.test(ua) ? 'Samsung' : /Edg(A|iOS)?\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrom(e|ium)|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'other', device = !TOUCH ? 'computer' : Math.min(globalThis.screen?.width ?? 0, globalThis.screen?.height ?? 0) < 600 ? 'phone' : 'tablet';
const level = v => v === 0 ? 'off' : v < 1 ? 'softer' : 'louder', sets = () => { const s = memory.set, o = []; for (const k in PLAIN) if (s[k] !== PLAIN[k]) o.push(`${k}:${s[k] ? 'on' : 'off'}`); for (const k of ['music', 'sound']) if (s[k] !== 1) o.push(`${k}:${level(s[k])}`); if (s.letters !== 1) o.push('letters:bigger'); return o.join(' '); };
/** where somebody comes from: the word after ?from= in a link, or the name of the site before, never the page there. The apps of LinkedIn, Instagram and Facebook do not say it, but their browsers have a name */
const came = () => { const tag = Q.get('from'); if (tag) return tag.slice(0, 40); const app = /LinkedInApp|Instagram|FBA[NV]/.exec(ua)?.[0]; if (app) return {LinkedInApp: 'linkedin', Instagram: 'instagram'}[app] ?? 'facebook'; try { const h = new URL(document.referrer).hostname; return h === L.hostname || /(^|\.)sunsetride\.online$/.test(h) ? '' : h.slice(0, 60); } catch { return ''; } };
/** the same visit goes on when the light version opens the page anew for the next ride */
const visit = kept()?.id ? kept() : {id: id(), secs: 0, rides: 0, first: !known(), start: 0, from: came(), fresh: {}};
let since = 0, ride = null, said = '', saidAt = -1e9; const clock = () => performance.now(), awake = () => { if (since) { visit.secs += (clock() - since) / 1000; since = 0; } if (typeof document !== 'undefined' && !document.hidden) since = clock(); }, keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(visit)); } catch { /* a private window: then it is a new visit after each ride */ } };
const post = async (path, o) => { try { const r = await fetch('./api/' + path, {method: 'POST', body: JSON.stringify(TEST ? {...o, test: true} : o), headers: {'Content-Type': 'text/plain'}}); return await r.json(); } catch { return {no: 'away'}; } };
export const online = {
  look: () => ({}), fresh: visit.fresh ??= {}, tried: visit.step ?? '',
  get on() { return PUBLIC && memory.set.share !== false; },
  /** the start: which step it has reached, which version, how many milliseconds it took. If the last start broke off in the middle, only this one can tell */
  step(step, how, ms, err = '') { visit.step = step; visit.how = how; if (step === 'open' && !visit.start) visit.start = Math.round(ms); if (!visit.err) visit.err = err ? `${how}, ${step}: ${err}` : BEFORE?.step && !/^(open|left|no chip)$/.test(BEFORE.step) ? `${BEFORE.how}: broke off at ${BEFORE.step}` : ''; },
  /** a ride rolls. It is told at once: the list of high scores wants to know when it began */
  begin(o) { ride = {id: id(), secs: 0, mark: 0, points: 0, chain: 0, done: false, rest: '', ...o}; visit.rides++; this.now = ride; this.tell(); },
  /** the ride is over. done: it went to its very end */
  end(done) { if (!ride || ride.over) return; Object.assign(ride, this.look(), {done: !!done, over: true}); const f = this.fresh[ride.kind]; if (done && ride.begun === 'top' && ride.points >= 200 && ride.points > (memory.shared[ride.kind]?.points ?? 0) && ride.points > (f?.points ?? 0)) this.fresh[ride.kind] = {run: ride.id, points: ride.points}; this.told = this.tell(); },
  /** what the player does in the break */
  did(what) { if (ride && !ride.rest.includes(what)) ride.rest = `${ride.rest} ${what}`.trim(); },
  /** how it all stands at this moment. bye: the page goes away or into the background */
  tell(bye = false) {
    awake(); keep(); if (!this.on) return null; if (ride && !ride.over) { try { Object.assign(ride, this.look()); } catch { /* in the middle of a change */ } } const r = ride && {...ride, over: undefined, secs: Math.round(ride.secs), points: Math.round(ride.points)}, v = {id: visit.id, from: visit.from || undefined, first: visit.first, rides: visit.rides, start: visit.start, step: visit.step, how: visit.how, err: visit.err, device, browser, sets: sets()}, same = JSON.stringify([v, r]);
    if (same === said && visit.secs - saidAt < 30 || bye && !visit.rides && visit.secs < 2) return null; said = same; saidAt = visit.secs; const text = JSON.stringify({visit: {...v, secs: Math.round(visit.secs)}, ride: r ?? undefined, test: TEST || undefined});
    if (bye && navigator.sendBeacon?.('./api/play', new Blob([text], {type: 'text/plain'}))) return null; return fetch('./api/play', {method: 'POST', body: text, keepalive: true, headers: {'Content-Type': 'text/plain'}}).catch(() => null);
  },
  /** {lists: {board: {of, top: [{id, name, points, sky, day}]}, wave, bike}, places: {board: 12}}: the ten best of each ride, and where one's own best or newest ride stands */
  async scores() { const q = new URLSearchParams(); for (const k of ['board', 'wave', 'bike']) { const p = this.fresh[k]?.points ?? memory.shared[k]?.points; if (p) q.set(k, p); } if (TEST) q.set('test', 1); try { return await (await fetch('./api/scores?' + q)).json(); } catch { return {no: 'away'}; } },
  /** a name for all rides that are waiting for one. {you: {board: {...}}, lists} or {no: why} */
  async enter(name) {
    if (this.told && !(await this.told)?.ok && ride) { said = ''; await this.tell(); }   // the end of the ride got lost on its way: once more
    const out = {you: {}}; let no = ''; memory.mine ||= id();
    for (const k of Object.keys(this.fresh)) { const r = await post('scores', {run: this.fresh[k].run, mine: memory.mine, name}); if (r.you) { out.you[k] = r.you; out.lists = r.lists; memory.shared[k] = {id: r.you.id, points: r.you.points}; memory.name = r.you.name; delete this.fresh[k]; } else { no = r.no ?? 'away'; if (/^(ride|whole|fair|used)$/.test(no)) delete this.fresh[k]; else break; } }
    remember(); keep(); return out.lists ? out : {no};
  },
  async leave() { const r = await post('scores/leave', {mine: memory.mine}); if (!r.no) { memory.shared = {}; memory.mine = ''; remember(); } return r; },
};
if (PUBLIC) { awake(); document.addEventListener('visibilitychange', () => { if (document.hidden) online.tell(true); else awake(); }); addEventListener('pagehide', () => online.tell(true)); }
