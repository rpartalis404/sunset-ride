// THE LEDGER: how people play, and the shared list of high scores. Plain SQL and plain numbers, so the tests run it without Cloudflare (tools/checks/online.mjs).
// Of a visit it keeps: a random number that is gone when the browser tab closes, the day, the name of the site somebody came from, what kind of device it was, how the start went, how long it lasted. Of a ride: which one, rider, sky, how far, how long, the points. No name, no address, nothing that recognizes somebody the next time.
// Of a high score: the name somebody typed, the points, the day, and a random number that only this player's browser knows (`mine`): with it one player stays one line in each list, and can take it away again.
//   const l = new Ledger((sql, ...values) => rows, () => milliseconds)     every method answers with plain objects
import {LANDMARKS} from '../src/rules/landmarks.js';
import {nameOf} from './names.js';
/** ride: its name among the landmarks; least: seconds that nobody can stay below on a whole ride. MOST: points a minute that nobody reaches (a simulated player who plans every jump without a mistake: 77,000 on the bike, 72,000 on the skateboard; whoever hammers all buttons: 15,000 to 25,000) */
export const KINDS = {board: {ride: 'street', least: 240}, wave: {ride: 'sea', least: 120}, bike: {ride: 'park', least: 300}}, MOST = 130000, TOP = 10;
/** whoever opens the page with the numbers first chooses its password. That is possible for two weeks; a higher ROUND forgets the password and begins anew */
const ROUND = 1, OPEN_UNTIL = Date.parse('2027-01-10T08:00:00Z'), STAY = 90 * 864e5;
const TABLES = [
  `CREATE TABLE IF NOT EXISTS visit (id TEXT PRIMARY KEY, day TEXT NOT NULL, at INTEGER NOT NULL, secs INTEGER NOT NULL DEFAULT 0, rides INTEGER NOT NULL DEFAULT 0, first INTEGER NOT NULL DEFAULT 0, device TEXT NOT NULL DEFAULT '', browser TEXT NOT NULL DEFAULT '', how TEXT NOT NULL DEFAULT '', start INTEGER NOT NULL DEFAULT 0, step TEXT NOT NULL DEFAULT '', err TEXT NOT NULL DEFAULT '', sets TEXT NOT NULL DEFAULT '', test INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS visit_day ON visit (day)`,
  `CREATE TABLE IF NOT EXISTS source (visit TEXT PRIMARY KEY, day TEXT NOT NULL, site TEXT NOT NULL, test INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`,   /* a table of its own: the one of the visits is full of real numbers already */
  `CREATE INDEX IF NOT EXISTS source_day ON source (day)`,
  `CREATE TABLE IF NOT EXISTS ride (id TEXT PRIMARY KEY, visit TEXT NOT NULL, day TEXT NOT NULL, at INTEGER NOT NULL, kind TEXT NOT NULL, who TEXT NOT NULL DEFAULT '', sky TEXT NOT NULL DEFAULT '', evening INTEGER NOT NULL DEFAULT 0, begun TEXT NOT NULL DEFAULT '', secs INTEGER NOT NULL DEFAULT 0, mark INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 0, chain INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, hands TEXT NOT NULL DEFAULT '', fps INTEGER NOT NULL DEFAULT 0, slow INTEGER NOT NULL DEFAULT 0, rest TEXT NOT NULL DEFAULT '', used INTEGER NOT NULL DEFAULT 0, test INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS ride_day ON ride (day)`,
  `CREATE TABLE IF NOT EXISTS score (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, mine TEXT NOT NULL, name TEXT NOT NULL, points INTEGER NOT NULL, who TEXT NOT NULL DEFAULT '', sky TEXT NOT NULL DEFAULT '', day TEXT NOT NULL, at INTEGER NOT NULL, test INTEGER NOT NULL DEFAULT 0, UNIQUE (kind, mine))`,
  `CREATE INDEX IF NOT EXISTS score_top ON score (kind, points)`,
  `CREATE TABLE IF NOT EXISTS setting (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID`];
const ID = /^[a-z0-9-]{8,40}$/i, pacific = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit'});
/** the day in San Francisco: 2026-12-26 */
export const dayOf = t => pacific.format(t);
const num = (v, most) => Math.max(0, Math.min(most, Math.round(+v || 0))), one = (v, ...of) => of.includes(v) ? v : '', word = (v, long) => String(v ?? '').replace(/[^\w .,:()/'-]/g, '').slice(0, long);
/** the sites people come from, by the names everybody knows; any other keeps the name of its site */
const SITES = [['LinkedIn', /linkedin|^lnkd\.in$/], ['Hacker News', /^news\.ycombinator\.com$|^hn$/], ['Reddit', /reddit/], ['Gmail', /^mail\.google\.|android\.gm$/], ['Gemini', /^gemini\.google\./], ['Google', /(^|\.)google\.[a-z.]+$|googlequicksearchbox/], ['Bing', /(^|\.)bing\.com$/], ['DuckDuckGo', /duckduckgo/], ['X', /^(t\.co|x|x\.com|(.*\.)?twitter(\..*)?)$/], ['Instagram', /instagram/], ['Facebook', /facebook/], ['GitHub', /^github(\.com)?$/], ['three.js', /(^|\.)threejs\.org$|^threejs$/], ['ChatGPT', /^chatgpt\.com$|^chat\.openai\.com$/], ['Claude', /^claude\.ai$/], ['Perplexity', /perplexity/], ['SFist', /(^|\.)sfist(\.com)?$/], ['Sunset Beacon', /richmondsunsetnews/]];
export const siteOf = v => { const s = String(v ?? '').toLowerCase().replace(/[^a-z0-9.-]/g, '').replace(/^www\./, '').slice(0, 40); return s && (SITES.find(([, re]) => re.test(s))?.[0] ?? s); };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), code = s => new TextEncoder().encode(s), digest = async s => hex(await crypto.subtle.digest('SHA-256', code(s))), random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const slowly = async (password, salt) => hex(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: code(salt), iterations: 25000}, await crypto.subtle.importKey('raw', code(password), 'PBKDF2', false, ['deriveBits']), 256));

export class Ledger {
  constructor(q, now = Date.now) { this.q = q; this.now = now; this.seen = new Map(); this.kept = null; for (const t of TABLES) q(t); }
  /** no more than `most` times within `ms` for one address. The addresses stay in memory for a moment and are never written down */
  may(what, who, most, ms) { const t = this.now(), k = what + who, s = this.seen.get(k); if (this.seen.size > 5000) this.seen.clear(); if (!s || t - s.t > ms) { this.seen.set(k, {t, n: 1}); return true; } return ++s.n <= most; }

  /* ---- how people play ---- */
  /** o: {visit: {...}, ride: {...} or nothing}, always as it stands at this moment: the same visit or ride once more only moves its numbers on. Returns the HTTP status */
  play(o, who = '') {
    if (!this.may('play', who, 90, 6e4)) return 429; const t = this.now(), day = dayOf(t), v = o?.visit, r = o?.ride, test = o?.test ? 1 : 0; if (!ID.test(v?.id ?? '')) return 400;
    this.q(`INSERT INTO visit (id, day, at, secs, rides, first, device, browser, how, start, step, err, sets, test) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET secs = max(secs, excluded.secs), rides = max(rides, excluded.rides), how = excluded.how, start = CASE WHEN start > 0 THEN start ELSE excluded.start END, step = excluded.step, err = excluded.err, sets = excluded.sets`,
      v.id, day, t, num(v.secs, 86400), num(v.rides, 500), v.first ? 1 : 0, one(v.device, 'phone', 'tablet', 'computer'), one(v.browser, 'Safari', 'Chrome', 'Edge', 'Firefox', 'Samsung', 'other'), one(v.how, 'full', 'light', 'light gl'), num(v.start, 600000), word(v.step, 24), word(v.err, 120), word(v.sets, 120), test);
    const site = siteOf(v.from); if (site) this.q('INSERT INTO source (visit, day, site, test) VALUES (?, ?, ?, ?) ON CONFLICT (visit) DO NOTHING', v.id, day, site, test);
    if (!r || !ID.test(r.id ?? '') || !KINDS[r.kind]) return 204;
    this.q(`INSERT INTO ride (id, visit, day, at, kind, who, sky, evening, begun, secs, mark, points, chain, done, hands, fps, slow, rest, test) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET secs = max(secs, excluded.secs), mark = max(mark, excluded.mark), points = CASE WHEN used THEN points ELSE max(points, excluded.points) END, chain = max(chain, excluded.chain), done = max(done, excluded.done), sky = excluded.sky, hands = excluded.hands, fps = excluded.fps, slow = excluded.slow, rest = excluded.rest WHERE visit = excluded.visit`,
      r.id, v.id, day, t, r.kind, one(r.who, 'guy', 'girl'), one(r.sky, 'sunset', 'fog'), num(r.evening, 4), word(r.begun, 16), num(r.secs, 36000), num(r.mark, 40), num(r.points, 1e8), num(r.chain, 1e8), r.done ? 1 : 0, one(r.hands, 'keys', 'touch', 'pad'), num(r.fps, 240), num(r.slow, 100), word(r.rest, 24), test);
    return 204;
  }

  /* ---- the shared list ---- */
  /** the ten best of each ride, and how many players there are. test: also the lines that only tests have written */
  lists(test = false) { const get = () => Object.fromEntries(Object.keys(KINDS).map(k => [k, {of: this.q('SELECT count(*) n FROM score WHERE kind = ? AND test <= ?', k, +test)[0].n, top: this.q('SELECT id, name, points, sky, day FROM score WHERE kind = ? AND test <= ? ORDER BY points DESC, at LIMIT ?', k, +test, TOP)}])); return test ? get() : this.kept ??= get(); }
  /** the place these points would get, or have (at: since when) */
  place(kind, points, test = false, at = 9e15) { return 1 + this.q('SELECT count(*) n FROM score WHERE kind = ? AND test <= ? AND (points > ? OR points = ? AND at < ?)', kind, +test, points, points, at)[0].n; }
  /** what the page of high scores asks for: the lists, and where a ride with these points stands or would stand, {board: 12340} */
  scores({test, ...points} = {}) { const places = {}; for (const k in KINDS) if (points[k] > 0) places[k] = this.place(k, num(points[k], 1e8), !!test); return {lists: this.lists(!!test), places}; }
  /** could this ride have happened? Nobody can prove it (the game runs in the player's browser), but whoever cheats has to wait as long as a real ride takes, and stays within what one could reach */
  fair(r) { const past = (this.now() - r.at) / 1000; return r.secs >= KINDS[r.kind].least && past >= r.secs * .9 - 5 && r.points <= MOST * r.secs / 60; }
  /** a name for the ride that has just ended. {you: {kind, id, name, points, place, of, better}, lists}  or  {no: 'empty' | 'link' | 'number' | 'rude' | 'slow' | 'ride' | 'whole' | 'fair' | 'used'} */
  enter({run, mine, name} = {}, who = '') {
    const say = nameOf(name); if (say.no) return say; if (!this.may('enter', who, 20, 6e5)) return {no: 'slow'}; if (!ID.test(mine ?? '') || !ID.test(run ?? '')) return {no: 'ride'};
    const r = this.q('SELECT * FROM ride WHERE id = ?', run)[0]; if (!r) return {no: 'ride'}; if (r.begun !== 'top' || !r.done || r.points < 200) return {no: 'whole'}; if (!this.fair(r)) return {no: 'fair'};
    const t = this.now(), had = this.q('SELECT * FROM score WHERE kind = ? AND mine = ?', r.kind, mine)[0]; if (r.used && !had) return {no: 'used'}; const better = !had || r.points > had.points;   // (the same ride once more: somebody corrects their name)
    if (!had) this.q('INSERT INTO score (kind, mine, name, points, who, sky, day, at, test) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', r.kind, mine, say.name, r.points, r.who, r.sky, dayOf(t), t, r.test); else if (better) this.q('UPDATE score SET points = ?, who = ?, sky = ?, day = ?, at = ?, test = ? WHERE id = ?', r.points, r.who, r.sky, dayOf(t), t, r.test, had.id);
    this.q('UPDATE score SET name = ? WHERE mine = ?', say.name, mine); this.q('UPDATE ride SET used = 1 WHERE id = ?', run); this.kept = null; const s = this.q('SELECT * FROM score WHERE kind = ? AND mine = ?', r.kind, mine)[0], lists = this.lists(!!s.test);
    return {you: {kind: r.kind, id: s.id, name: s.name, points: s.points, place: this.place(r.kind, s.points, !!s.test, s.at), of: lists[r.kind].of, better}, lists};
  }
  /** a player takes their own lines away */
  leave({mine} = {}) { if (!ID.test(mine ?? '')) return {gone: 0}; const n = this.q('SELECT count(*) n FROM score WHERE mine = ?', mine)[0].n; this.q('DELETE FROM score WHERE mine = ?', mine); this.kept = null; return {gone: n}; }

  /* ---- the page with the numbers, for the owner alone ---- */
  /** the door of that page: 'new' (nobody has chosen a password yet), 'closed' (nobody did in time), 'locked', or 'open' for whoever brings the right key along */
  async door(key) {
    if (key) { const d = this.q('SELECT value FROM setting WHERE key = ?', 'key:' + await digest(key))[0]; if (d && +d.value > this.now()) return 'open'; } return this.q('SELECT value FROM setting WHERE key = ?', 'lock:' + ROUND).length ? 'locked' : this.now() < OPEN_UNTIL ? 'new' : 'closed'; }
  /** {key} for the right password (the first one that is typed becomes the password), or {no: 'short' | 'wrong' | 'slow' | 'closed'} */
  async unlock(password, who = '') {
    if (!this.may('unlock', who, 8, 6e5) || !this.may('unlock', '', 60, 36e5)) return {no: 'slow'}; const p = String(password ?? '').slice(0, 200), is = await this.door(); if (is === 'closed') return {no: 'closed'};
    if (is === 'new') { if (p.length < 8) return {no: 'short'}; const salt = random(16), hash = await slowly(p, salt); if (this.q('SELECT key FROM setting WHERE key = ?', 'lock:' + ROUND).length) return {no: 'wrong'}; this.q('INSERT INTO setting (key, value) VALUES (?, ?)', 'lock:' + ROUND, JSON.stringify({salt, hash})); }
    else { const l = JSON.parse(this.q('SELECT value FROM setting WHERE key = ?', 'lock:' + ROUND)[0].value); if (await slowly(p, l.salt) !== l.hash) return {no: 'wrong'}; }
    const key = random(32); this.q("DELETE FROM setting WHERE key LIKE 'key:%' AND CAST(value AS INTEGER) < ?", this.now()); this.q('INSERT INTO setting (key, value) VALUES (?, ?)', 'key:' + await digest(key), String(this.now() + STAY)); return {key};
  }
  async lock(key) { if (key) this.q('DELETE FROM setting WHERE key = ?', 'key:' + await digest(key)); return {}; }
  /** takes a line out of the list */
  remove(id) { this.q('DELETE FROM score WHERE id = ?', num(id, 1e12)); this.kept = null; return this.names(); }
  /** the newest names first, so a bad one is seen at once */
  names() { return this.q('SELECT id, kind, name, points, day FROM score WHERE test = 0 ORDER BY at DESC LIMIT 200'); }
  /** everything the page shows. days: 1 today, 7, 30, 0 since the beginning */
  numbers(days = 7) {
    const from = days ? dayOf(this.now() - (num(days, 4000) - 1) * 864e5) : '', w = 'test = 0 AND day >= ?', r = w + ' AND secs >= 10', q = (sql, ...v) => this.q(sql, from, ...v), count = (table, what, where = w) => q(`SELECT ${what} k, count(*) n FROM ${table} WHERE ${where} AND ${what} != '' GROUP BY 1 ORDER BY 2 DESC`);
    /* the value that stands at this share of all: .5 is the one in the middle */ const at = (table, what, where, share, ...v) => { const n = q(`SELECT count(*) n FROM ${table} WHERE ${where}`, ...v)[0].n; return n ? q(`SELECT ${what} x FROM ${table} WHERE ${where} ORDER BY 1 LIMIT 1 OFFSET ?`, ...v, Math.min(n - 1, Math.floor(n * share)))[0].x : null; };
    const visits = q(`SELECT day, count(*) visits, sum(rides > 0) played, sum(first AND rides > 0) fresh, sum(first) news FROM visit WHERE ${w} GROUP BY day`), rides = q(`SELECT day, count(*) rides, sum(secs) secs, sum(done) done FROM ride WHERE ${r} GROUP BY day`), line = new Map(); for (const d of [...visits, ...rides]) line.set(d.day, {visits: 0, played: 0, fresh: 0, rides: 0, secs: 0, done: 0, ...line.get(d.day), ...d});
    const reach = {}; for (const k in KINDS) { const list = LANDMARKS.find(l => l.ride === KINDS[k].ride).list.filter(m => m.place !== 'hill'), got = q(`SELECT CASE WHEN done THEN 99 ELSE mark END m, count(*) n FROM ride WHERE ${r} AND kind = ? AND begun = 'top' GROUP BY 1`, k), of = got.reduce((a, b) => a + b.n, 0); reach[k] = {of, marks: [...list.map((m, i) => ({name: m.name, n: got.reduce((a, b) => a + (b.m >= i ? b.n : 0), 0)})), {name: 'To the very end', n: got.reduce((a, b) => a + (b.m === 99 ? b.n : 0), 0)}]}; }
    return {from, today: dayOf(this.now()), since: this.q('SELECT min(day) d FROM visit WHERE test = 0')[0].d, days: [...line.values()].sort((a, b) => a.day < b.day ? -1 : 1),
      kinds: Object.keys(KINDS).map(k => ({kind: k, ...q(`SELECT count(*) rides, coalesce(sum(done), 0) done, coalesce(sum(secs), 0) secs, coalesce(max(points), 0) best, sum(begun = 'top') top FROM ride WHERE ${r} AND kind = ?`, k)[0], mid: at('ride', 'points', r + " AND kind = ? AND done = 1 AND begun = 'top'", .5, k)})), reach,
      who: count('ride', 'who', r), sky: count('ride', 'sky', r), hands: count('ride', 'hands', r), rest: ['drink', 'snack', 'pictures'].map(k => ({k, n: q(`SELECT count(*) n FROM ride WHERE ${r} AND done = 1 AND rest LIKE ?`, `%${k}%`)[0].n})), begun: count('ride', 'begun', r + " AND begun != 'top'").map(b => ({k: LANDMARKS.flatMap(l => l.list).find(m => m.id === b.k)?.name ?? b.k, n: b.n})),
      sites: q('SELECT s.site k, count(*) n, sum(v.rides > 0) played FROM source s JOIN visit v ON v.id = s.visit WHERE s.test = 0 AND s.day >= ? GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 15'), device: count('visit', 'device'), browser: count('visit', 'browser'), how: count('visit', 'how'), start: {mid: at('visit', 'start', w + ' AND start > 0', .5), most: at('visit', 'start', w + ' AND start > 0', .9)}, stay: at('visit', 'secs', w + ' AND rides > 0', .5),
      smooth: ['full', 'light', 'light gl'].map(h => ({k: h, n: q(`SELECT count(*) n FROM ride WHERE ${r} AND fps > 0 AND visit IN (SELECT id FROM visit WHERE how = ?)`, h)[0].n, fps: at('ride', 'fps', r + ' AND fps > 0 AND visit IN (SELECT id FROM visit WHERE how = ?)', .5, h)})).filter(s => s.n),
      stuck: q(`SELECT device, browser, err, count(*) n, sum(start > 0) later FROM visit WHERE ${w} AND err != '' GROUP BY 1, 2, 3 ORDER BY 4 DESC LIMIT 20`), gone: q(`SELECT count(*) n FROM visit WHERE ${w} AND start = 0 AND err = ''`)[0].n, silent: q(`SELECT count(*) n FROM ride WHERE ${w} AND secs = 0 AND at < ?`, this.now() - 36e5)[0].n,
      sets: Object.entries(q(`SELECT sets, count(*) n FROM visit WHERE ${w} AND sets != '' GROUP BY 1`).reduce((o, s) => { for (const k of s.sets.split(' ')) o[k] = (o[k] ?? 0) + s.n; return o; }, {})).map(([k, n]) => ({k, n})).sort((a, b) => b.n - a.n), names: this.names()};
  }
}
