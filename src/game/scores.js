// HIGH SCORES: the best five of every ride, with evening, rider and sky. Only in this browser.
//   const book = new Book(memory, remember)     book.start(name, whole): a ride begins (whole: from its very start, only then it counts)     book.update(dt, news, ride)     book.close(day, who, sky) -> {total, best, first}: it is over, write it down     book.now: the points of the ride that is on, or null
//   const page = new Scores(memory, leave)     page.open()  page.key(code)  page.on
import './pages.css';
import {Score, enter} from '../rules/score.js';
import {cap, icon, hand} from './glyphs.js';
const KIND = {street: 'board', sea: 'wave', park: 'bike', east: 'bike', hill: 'bike'}, ROWS = [['board', 'Skate', 'skate'], ['wave', 'Surf', 'surf'], ['bike', 'Bike', 'bike']], DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export class Book {
  constructor(memory, remember) { this.m = memory; this.save = remember; this.all = {board: new Score('board'), wave: new Score('wave'), bike: new Score('bike')}; this.now = null; this.id = 0; }
  /** the bike rides through three places: park, beyond the lake, the last road. It is one ride */
  start(name, whole) { this.now = this.all[KIND[name]].reset(); this.now.whole = whole; this.now.run = ++this.id + '-' + Math.round(performance.now()); }
  goOn(name) { const s = this.all[KIND[name]]; if (this.now !== s) { this.now = s; } }
  update(dt, news, ride) { this.now?.update(dt, news, ride); }
  best(kind) { return this.m.points[kind]?.[0]?.v ?? 0; }
  /** best: what was the best before, first: this one is better than all others */
  close(day, who, sky) {
    const s = this.now; if (!s) return null; const total = s.end(), list = this.m.points[s.kind] ??= [], i = list.findIndex(r => r.run === s.run); if (i >= 0) list.splice(i, 1); const best = list[0]?.v ?? 0; let place = -1; if (s.whole && total >= 200) { place = enter(list, {v: total, day, who, sky, at: new Date().toISOString().slice(0, 10), run: s.run}); this.save(); } return {total, best, first: place === 0 && best > 0, whole: s.whole}; }
}
export class Scores {
  constructor(memory, leave) { this.m = memory; this.leave = leave; this.on = false; const e = this.el = document.createElement('div'); e.id = 'scores'; e.className = 'page'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'High scores'); document.body.append(e); e.addEventListener('click', ev => { if (ev.target.closest('.leave')) this.close(); }); }
  open() {
    this.on = true; const n = v => v.toLocaleString('en-US'); this.el.innerHTML = `<div class="sheet"><header><h2>High scores</h2><button type="button" class="leave">Done${hand.now === 'touch' ? '' : cap('pause')}</button></header><div class="tables">${ROWS.map(([k, name, pic]) => { const l = this.m.points[k] ?? []; return `<div class="glass"><h3>${icon(pic)}${name}</h3><ol>${[0, 1, 2, 3, 4].map(i => l[i] ? `<li><b>${n(l[i].v)}</b><span>${DAYS[l[i].day] ?? ''}, ${l[i].sky === 'fog' ? 'fog' : 'sunset'}, ${l[i].who}</span></li>` : '<li class="none_"><b>–</b></li>').join('')}</ol></div>`; }).join('')}</div><p class="note">Two tricks in one jump multiply. Land on an edge and the combo goes on: a rail, a bench, a log, the lip of a wave. On plain ground the points are yours. Only rides from their very start count here.</p></div>`; this.el.classList.add('on'); this.el.querySelector('.leave').focus({preventScroll: true});
  }
  close() { this.on = false; this.el.classList.remove('on'); document.activeElement?.blur?.(); this.leave(); }
  key(code) { if (/^(Escape|KeyP|Space|Enter|Pad(sink|pause|trick1))$/.test(code)) this.close(); return true; }
}
