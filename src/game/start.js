// THE START SCREEN: one glass panel beside the living picture. Which ride, who, which sky, and one big button. The camera flies to whom you choose (title.js).
//   const start = new Start({pick, go, list, settings})     start.set({rider, sky, ride, from: [names], at})     start.open(row)     start.close()     start.key(code) -> true if it was meant for the menu     start.on
//   pick(row, step or value): 'evening' ±1, 'rider' 'guy' | 'girl', 'sky' 'sunset' | 'fog', 'ride' 0 | 1 | 2, 'from' ±1. The game answers with set()
// Rows from above: 0 the evening, 1 the ride, 2 the rider and beside it 3 the sky, 4 from where (only once something was found), 5 two quiet links. Space rides from everywhere, Enter too, except on a link.
import {seg, choose, cap, icon, hand, recap} from './glyphs.js';
const RIDES = [[0, 'Skate', 'skate'], [1, 'Surf', 'surf'], [2, 'Bike', 'bike']], ABOUT = ['From Sutro Tower down to the ocean', 'Five waves at Ocean Beach', 'Up Golden Gate Park to a concert at Kezar'];
const CHOICES = {ride: [0, 1, 2], rider: ['guy', 'girl'], sky: ['sunset', 'fog']}, IDS = ['evening', 'ride', 'rider', 'sky', 'from', 'more'];
export class Start {
  constructor({pick, go, places = () => {}, list = () => {}, settings = () => {}}) {
    this.pick = pick; this.go = go; this.links = [places, list, settings]; this.link = 0; this.on = false; this.is = {rider: 'guy', sky: 'sunset', ride: 0, from: [], at: 0}; const box = this.el = document.getElementById('start'), date = document.getElementById('evening'), title = document.getElementById('title'); if (!box) return;
    box.innerHTML = `<div class="glass panel">${seg('ride', 'Ride', RIDES, 'tall')}<p class="about"></p><div class="pair">${seg('rider', 'Rider', [['guy', 'Guy'], ['girl', 'Girl']])}${seg('sky', 'Sky', [['sunset', 'Sunset', 'sunset'], ['fog', 'Fog', 'fog']])}</div>
<div class="from none" data-row="from"><button type="button" tabindex="-1" data-step="-1" aria-label="Before">${icon('chevron', 'style="transform:scaleX(-1)"')}</button><img alt=""><p><span>Start from</span><b></b></p><button type="button" tabindex="-1" data-step="1" aria-label="Next">${icon('chevron')}</button></div>
<button type="button" tabindex="-1" class="go"><span>Ride</span>${cap('sink', 'arrows')}</button></div><div class="more" data-row="more"><button type="button" tabindex="-1" data-link="0">Go to a landmark</button><button type="button" tabindex="-1" data-link="1">Tricks and controls${cap('tricks', 'arrows')}</button><button type="button" tabindex="-1" data-link="2">Settings${cap('pause', 'arrows')}</button></div>`;
    this.rows = IDS.map(id => title.querySelector(`[data-row=${id}]`)); this.about = box.querySelector('.about'); this.now = 1;
    title.addEventListener('pointermove', e => { const r = e.target.closest?.('[data-row]'); if (!r || !this.on) return; const b = e.target.closest('[data-link]'); if (b) this.link = +b.dataset.link; this.focus(this.rows.indexOf(r)); });
    title.addEventListener('click', e => {
      if (!this.on) return; const b = e.target.closest('button'), row = b?.closest('[data-row]')?.dataset.row; if (!b) return; if (b.classList.contains('go')) return this.go(); if (b === date) return this.pick('evening', 1);
      if (b.dataset.link) return this.links[+b.dataset.link](); if (b.dataset.step) return this.pick('from', +b.dataset.step); if (row) this.pick(row, row === 'ride' ? +b.dataset.v : b.dataset.v); });
    this.show();
  }
  set(is) { Object.assign(this.is, is); this.show(); }
  /** the small picture of the found moment that the camera stands beside */
  photo(url) { const i = this.el?.querySelector('.from img'); if (i && i.src_ !== url) { i.src_ = url; if (url) i.src = url; i.style.display = url ? '' : 'none'; } }
  show() {
    const o = this.is; if (!this.el) return; for (const k of ['ride', 'rider', 'sky']) choose(this.rows[IDS.indexOf(k)], o[k]);
    const best = o.best?.[o.ride], key = o.ride + ':' + (best || ''); if (this.about.now_ !== key) { const first = this.about.now_ === undefined; this.about.now_ = key; this.about.textContent = ABOUT[o.ride] + (best ? `  ·  Best ${best.toLocaleString('en-US')}` : ''); if (!first) this.about.animate([{opacity: 0, transform: 'translateY(.35em)'}, {opacity: 1, transform: 'none'}], {duration: 320, easing: 'ease-out'}); }
    const f = this.rows[4], many = o.from.length > 1; f.classList.toggle('none', !many); f.querySelector('b').textContent = o.from[o.at] ?? ''; if (!many && this.now === 4) this.focus(2);
  }
  focus(k) { this.now = k; this.rows.forEach((r, i) => r.classList.toggle('now', i === k)); this.el.querySelectorAll('[data-link]').forEach((b, i) => b.classList.toggle('now', k === 5 && i === this.link)); }
  open(row = 1) { this.on = true; document.body.classList.add('starting'); this.link = 0; if (this.el) this.focus(row); }
  close() { this.on = false; document.body.classList.remove('starting'); }
  key(code) {
    if (!this.on) return false; if (this.hand !== hand.now) { this.hand = hand.now; recap(this.el, true); } const row = this.now, many = this.is.from.length > 1;
    if (/^(ArrowDown|KeyS)$/.test(code)) this.focus(row === 0 ? 1 : row === 1 ? 2 : row === 4 || !many ? 5 : row === 5 ? 5 : 4);
    else if (/^(ArrowUp|KeyW)$/.test(code)) this.focus(row === 5 ? many ? 4 : 2 : row === 4 ? 2 : row === 1 ? 0 : row === 0 ? 0 : 1);
    else if (/^(ArrowLeft|KeyA|ArrowRight|KeyD)$/.test(code)) {
      const d = /Left|KeyA/.test(code) ? -1 : 1; if (row === 0) this.pick('evening', d); else if (row === 4) this.pick('from', d); else if (row === 5) { this.link = Math.max(0, Math.min(2, this.link + d)); this.focus(5); }
      else { const id = IDS[row], l = CHOICES[id], i = l.indexOf(this.is[id]) + d; if (i >= 0 && i < l.length) this.pick(id, l[i]); else if (row === 2 && d > 0) this.focus(3); else if (row === 3 && d < 0) this.focus(2); }
    } else if (/^(Space|Enter|Padsink)$/.test(code)) { if (row === 5 && code !== 'Space') { this.links[this.link](); this.focus(1); } else this.go(); } else return false; return true;   // the big button says space, so space always rides; Enter opens a link, and back from its page one stands on the rides again
  }
}
