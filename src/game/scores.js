// HIGH SCORES. Two lists: everybody's ten best of each ride with the names they typed (only at the public address, shared/online.js), and one's own best five of each ride, with evening, rider and sky, which stay in this browser.
//   const book = new Book(memory, remember)     book.start(name, whole): a ride begins (whole: from its very start, only then it counts)     book.update(dt, news, ride)     book.close(day, who, sky) -> {total, best, first}: it is over, write it down     book.now: the points of the ride that is on, or null
//   const page = new Scores(memory, leave)     page.open(kind)  page.key(code)  page.on
import './pages.css';
import {Score, enter} from '../rules/score.js';
import {cap, icon, hand, seg, choose} from './glyphs.js';
import {online} from '../shared/online.js';
const KIND = {street: 'board', sea: 'wave', park: 'bike', east: 'bike', hill: 'bike'}, ROWS = [['board', 'Skate', 'skate'], ['wave', 'Surf', 'surf'], ['bike', 'Bike', 'bike']], DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], NAME = Object.fromEntries(ROWS);
export const kindOf = place => KIND[place];
export class Book {
  constructor(memory, remember) { this.m = memory; this.save = remember; this.all = {board: new Score('board'), wave: new Score('wave'), bike: new Score('bike')}; this.now = null; this.id = 0; }
  /** the bike rides through three places: park, beyond the lake, the last road. It is one ride */
  start(name, whole) { this.now = this.all[KIND[name]].reset(); this.now.whole = whole; this.now.quiet = false; this.now.run = ++this.id + '-' + Math.round(performance.now()); }
  goOn(name) { const s = this.all[KIND[name]]; if (this.now !== s) { this.now = s; } }
  update(dt, news, ride) { this.now?.update(dt, news, ride); }
  best(kind) { return this.m.points[kind]?.[0]?.v ?? 0; }
  /** best: what was the best before, first: this one is better than all others */
  close(day, who, sky) {
    const s = this.now; if (!s) return null; const total = s.end(), list = this.m.points[s.kind] ??= [], i = list.findIndex(r => r.run === s.run); if (i >= 0) list.splice(i, 1); const best = list[0]?.v ?? 0; let place = -1; if (s.whole && total >= 200) { place = enter(list, {v: total, day, who, sky, at: new Date().toISOString().slice(0, 10), run: s.run}); this.save(); } return {total, best, first: place === 0 && best > 0, whole: s.whole}; }
}
const n = v => v.toLocaleString('en-US'), make = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };   // (names are always set as text: whatever somebody typed stays words)
const WHY = {empty: 'Please type a nickname.', link: 'No links, please.', number: 'No long numbers, please.', rude: 'Please pick another name.', slow: 'That was a lot at once. Please try again in a few minutes.', away: 'The list can\u2019t be reached right now. Please try again in a moment.', broken: 'The list is resting right now. Please try again later.', else: 'This ride can\u2019t go on the list. It stays among your own.'};
const TWO = 'A trick counts once it is done. Two in one jump multiply. Land on an edge and the combo goes on: a rail, a bench, a log, the lip of a wave. On plain ground the points are yours. Only rides from their very start count here.', ONE = 'Finish a ride from its very start, and you can put a nickname here. Everybody has one line in each list: their best.';
export class Scores {
  constructor(memory, leave) {
    this.m = memory; this.leave = leave; this.on = false; this.view = 'all'; this.kind = 'board'; this.data = null; const e = this.el = document.createElement('div'); e.id = 'scores'; e.className = 'page'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'High scores'); document.body.append(e);
    e.innerHTML = `<div class="sheet"><header><h2>High scores</h2>${seg('view', 'Whose', [['all', 'Everyone'], ['own', 'Yours']])}<button type="button" class="leave"></button></header><form class="glass add none" novalidate><p aria-live="polite"><b></b><span></span></p><input type="text" name="on-the-list" maxlength="24" placeholder="Nickname" aria-label="Nickname" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done"><button type="submit">Add</button></form>${seg('kind', 'Ride', ROWS)}<div class="tables">${ROWS.map(([k, name, pic]) => `<div class="glass" data-kind="${k}"><h3>${icon(pic)}${name}<small></small></h3><ol></ol></div>`).join('')}</div><p class="note"><span></span><button type="button" class="off none"></button></p></div>`;
    const q = s => e.querySelector(s); this.form = q('.add'); this.input = q('input'); this.say = [q('.add b'), q('.add span')]; this.off = q('.off'); this.lists = Object.fromEntries(ROWS.map(([k]) => [k, q(`[data-kind=${k}] ol`)]));
    e.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.classList.contains('leave')) this.close(); else if (b === this.off) this.remove(); else if (b.dataset.v) { const row = b.closest('[data-row]').dataset.row; this[row] = b.dataset.v; this.draw(); } });
    this.form.addEventListener('submit', ev => { ev.preventDefault(); this.add(); }); this.input.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); this.close(); } }); this.input.addEventListener('input', () => { if (this.bad) { this.bad = ''; this.draw(); } });
  }
  /** kind: the ride that has just ended, if there is one */
  open(kind) {
    this.on = true; if (kind) this.kind = kind; this.view = online.on ? 'all' : 'own'; this.got = null; this.bad = ''; this.sure = false; this.input.value = this.m.name; this.el.querySelector('.leave').innerHTML = `Done${hand.now === 'touch' ? '' : cap('pause')}`; this.draw(); this.el.classList.add('on'); this.el.scrollTop = 0;
    const type = this.waiting && hand.now !== 'touch' && hand.now !== 'pad'; (type ? this.input : this.el.querySelector('.leave')).focus({preventScroll: true}); if (type) this.input.select(); if (online.on) online.scores().then(o => { if (o.lists || !this.data?.lists) this.data = o; else this.data.no = o.no; if (this.on) this.draw(); });
  }
  /** is there a ride that has no name in the list yet? */
  get waiting() { return online.on && !this.got && Object.keys(online.fresh).length > 0; }
  draw() {
    const all = this.view === 'all', d = this.data, e = this.el, row = (place, name, points, cls = '') => { const l = make('li', cls); l.append(make('i', '', place), make('span', 'name', name), make('b', '', points === '' ? '' : n(points))); return l; }; e.dataset.kind = this.kind; e.classList.toggle('alone', !online.on); choose(e.querySelector('[data-row=view]'), this.view); choose(e.querySelector('[data-row=kind]'), this.kind);
    for (const [k] of ROWS) {
      const rows = [], ours = this.m.shared[k], l = d?.lists?.[k]; e.querySelector(`[data-kind=${k}] small`).textContent = all && l?.of > 1 ? `${n(l.of)} riders` : '';
      if (all) { for (const [i, q] of (l?.top ?? []).entries()) rows.push(row(i + 1, q.name, q.points, q.id === ours?.id ? 'you' : '')); if (l && !rows.length) rows.push(row(1, 'Nobody yet. Be the first!', '', 'first')); if (l && ours && !l.top.some(q => q.id === ours.id) && !online.fresh[k] && d.places?.[k] > rows.length) rows.push(row(n(d.places[k]), this.m.name, ours.points, 'you')); while (rows.length < 10) rows.push(row(rows.length + 1, '', '', 'none_')); }
      else for (let i = 0; i < 5; i++) { const q = this.m.points[k]?.[i]; rows.push(q ? row(i + 1, `${DAYS[q.day] ?? ''}, ${q.sky === 'fog' ? 'fog' : 'sunset'}, ${q.who}`, q.v, 'own') : row(i + 1, '', '', 'none_')); }
      this.lists[k].replaceChildren(...rows);
    }
    const f = Object.entries(online.fresh), g = this.got && Object.values(this.got), show = all && online.on && (g || this.bad || f.length), [b, s] = this.say, list = k => `the ${NAME[k].toLowerCase()} list`; this.form.classList.toggle('none', !show); this.form.classList.toggle('done', !!g || !f.length); this.form.classList.toggle('bad', !!this.bad); this.form.classList.toggle('busy', !!this.busy);
    if (g) { b.textContent = g.length > 1 ? 'You\u2019re on the lists' : `Number ${n(g[0].place)}`; s.textContent = g.length > 1 ? g.map(q => `Number ${n(q.place)} on ${list(q.kind)}`).join(', ') : `You\u2019re on ${list(g[0].kind)} with ${n(g[0].points)} points.`; }
    else if (f.length || this.bad) { b.textContent = f.length > 1 ? f.map(([k, q]) => `${NAME[k]} ${n(q.points)}`).join(' and ') : f.length ? `${n(f[0][1].points)} points` : 'Sorry'; const at = f.length === 1 && d?.places?.[f[0][0]]; s.textContent = this.bad || (at ? `That is number ${n(at)} on ${list(f[0][0])}.` : 'Pick a nickname for the list.'); }
    e.querySelector('.note span').textContent = !all ? TWO : d?.no && !d.lists ? WHY.away : ONE; this.off.classList.toggle('none', !all || !Object.keys(this.m.shared).length || !!f.length); this.off.textContent = this.sure ? 'Really take my scores off?' : 'Take my scores off the list';
  }
  async add() {
    if (this.busy || !this.waiting) return; if (!this.input.value.trim()) { this.bad = WHY.empty; this.input.focus(); return this.draw(); } this.busy = true; this.draw(); const r = await online.enter(this.input.value); this.busy = false;
    if (r.lists) { this.got = r.you; this.bad = ''; this.data = {lists: r.lists, places: Object.fromEntries(Object.entries(r.you).map(([k, q]) => [k, q.place]))}; this.kind = Object.keys(r.you)[0]; this.input.blur(); this.el.querySelector('.leave').focus({preventScroll: true}); } else { this.bad = WHY[r.no] ?? WHY.else; this.form.animate?.([{transform: 'none'}, {transform: 'translateX(-.4em)'}, {transform: 'translateX(.4em)'}, {transform: 'none'}], {duration: 240}); } this.draw();
  }
  async remove() { if (!this.sure) { this.sure = true; return this.draw(); } this.sure = false; const r = await online.leave(); if (r.no) this.bad = WHY.away; this.got = null; const o = await online.scores(); if (o.lists) this.data = o; this.draw(); }
  close() { this.on = false; this.el.classList.remove('on'); document.activeElement?.blur?.(); this.leave(); }
  key(code) {
    if (/^Arrow(Left|Right)$|^Key[AD]$/.test(code) && online.on) { this.view = /Left|KeyA/.test(code) ? 'all' : 'own'; this.draw(); } else if (/^(Enter|Padsink)$/.test(code) && this.waiting && this.view === 'all') { if (this.input.value.trim()) this.add(); else this.input.focus(); } else if (/^(Escape|KeyP|Space|Enter|Pad(sink|pause|trick1))$/.test(code)) this.close(); return true; }
}
