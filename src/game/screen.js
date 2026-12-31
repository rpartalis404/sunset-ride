// THE FEW WORDS on the screen. The name lives in index.html, so that it stands there before any script has run. Nothing here is built while somebody rides: words change, lights go up and down.
import {EVENINGS} from './memory.js';
import {spell, hand, icon} from './glyphs.js';
import {Progress} from './progress.js';
const $ = id => document.getElementById(id), show = (e, on) => { if (e && e.on_ !== on) { e.on_ = on; e.classList.toggle('on', on); } };
const say = (e, text) => { if (e && e.text_ !== text) { e.text_ = text; e.textContent = text; } }, flag = (e, name, on) => { const k = name + '_'; if (e[k] !== on) { e[k] = on; e.classList.toggle(name, on); } };
const EVE = EVENINGS.map(e => e.split(',')[0] + ' evening');
export class Screen {
  constructor() {
    this.day = -1; this.stretchT = 0; this.last = ''; this.crossed = ''; this.tipIs = ''; for (const k of ['title', 'evening', 'line', 'tip', 'stretch', 'still', 'words', 'cross', 'trick', 'note', 'score']) this[k + 'El'] = $(k);
    this.plate = this.crossEl?.querySelector('.sign'); this.tipWords = this.tipEl?.querySelector('span'); this.bar = this.tipEl?.querySelector('.bar'); this.wait = new Progress(); if (this.titleEl) this.titleEl.on_ = true; this.evening_(0);
  }
  /** while the city is put together: the name of the step that is done, or how much of the one that is going on (0 to 1) */
  loading(name, k) { globalThis.__alive?.(); if (k === undefined) this.wait.at(name); else this.wait.part(name, k); }
  /** the painted picture gives way to the living one, and the menu comes up */
  open() { this.wait.done(); this.wordsEl?.classList.remove('loading'); const s = this.stillEl; if (s) { this.stillEl = null; s.style.opacity = 0; setTimeout(() => s.remove(), 1900); } }
  evening_(day) { if (day === this.day) return; const first = this.day < 0, e = this.eveningEl; this.day = day; if (!e) return; if (first) { say(e, EVE[day]); return; } e.style.opacity = 0; clearTimeout(this.later); this.later = setTimeout(() => { say(e, EVE[this.day]); e.style.opacity = 1; }, 220); }
  name(on) { show(this.titleEl, on); }
  /** one quiet line at the bottom, keys in braces: '{left right} Look'. '' takes it away */
  under(text) { const e = this.lineEl; if (!e) return; if (text && e.text_ !== text + hand.now) { e.text_ = text + hand.now; e.innerHTML = spell(text); } show(e, !!text); }
  /** the tip of the moment (hints.js): its words stay while it fades. null takes it away */
  tip(o) {
    const e = this.tipEl; if (!e) return; if (o) { const is = o.say + hand.now; if (this.tipIs !== is) { this.tipIs = is; this.tipWords.innerHTML = spell(o.say); } flag(e, 'down', o.down && !o.done); flag(e, 'done', o.done); const f = Math.round(o.fill * 60) / 60; if (this.fill !== f) { this.fill = f; this.bar.style.transform = `scaleX(${f})`; } } show(e, !!o);
  }
  /** what you have just done, small, below the rider: 'Kickflip + Indy'. now: the one that still runs, faint until it is done. won: what it brought: '+640'. '' takes it away */
  tricks(text, won = '', now = '') { const e = this.trickEl, on = !!(text || now); if (!e) return; if (on) { const [a, b, c] = e.children; say(a, text); say(b, now ? (text ? ' + ' : '') + now : ''); say(c, won); } show(e, on); }
  /** points, quiet in the corner: the number runs after the real one, below it what is still in the air: 620 x 2. total null: nothing there */
  points(dt, total, more = '') { const e = this.scoreEl; if (!e) return; if (total === null) { show(e, false); return; } show(e, true); const had = this.sum || 0, d = total - had; this.sum = Math.abs(d) < 6 || d < 0 ? total : had + d * (1 - 2 ** (-dt / .12)); const n = Math.round(this.sum / 10) * 10; if (this.sumIs !== n) { this.sumIs = n; say(e.firstElementChild, n.toLocaleString('en-US')); } say(e.lastElementChild, more); flag(e, 'live', !!more); }
  /** what a key has just switched, in the corner for two and a half seconds: a small drawing and one word, 'Fog', 'Sunset'. It answers at once, the sky itself takes its time */
  switched(pic, words) { const e = this.noteEl; if (!e) return; e.firstElementChild.innerHTML = `${icon(pic)}<span>${words}</span>`; if (e.on_) e.firstElementChild.animate([{transform: 'scale(.94)'}, {transform: 'none'}], {duration: 220, easing: 'cubic-bezier(.3, 1.6, .5, 1)'}); show(e, true); clearTimeout(this.noteT); this.noteT = setTimeout(() => show(e, false), 2500); }
  /** the name of a stretch, once, for four seconds */
  place(name) { if (!name || name === this.last) return; this.last = name; say(this.stretchEl, name); show(this.stretchEl, true); this.stretchT = 4.2; }
  /** the street's name slides past, black on white like the real signs */
  crossing(name) { const e = this.crossEl; if (!name || name === this.crossed || !e) return; this.crossed = name; say(this.plate, name); const w = innerWidth; e.getAnimations().forEach(a => a.cancel()); e.animate([{transform: `translateX(${w * .10}px)`, opacity: 0}, {transform: `translateX(${w * .012}px)`, opacity: 1, offset: .16, easing: 'linear'}, {transform: `translateX(${-w * .012}px)`, opacity: 1, offset: .80, easing: 'cubic-bezier(.5, 0, .9, .6)'}, {transform: `translateX(${-w * .10}px)`, opacity: 0}], {duration: 2700, easing: 'cubic-bezier(.1, .6, .3, 1)'}); }
  quiet() { this.tricks(''); this.crossed = ''; this.crossEl?.getAnimations().forEach(a => a.cancel()); show(this.stretchEl, false); this.stretchT = 0; this.last = ''; this.tip(null); }
  update(dt) { if (this.stretchT > 0 && (this.stretchT -= dt) <= 0) show(this.stretchEl, false); }
}
