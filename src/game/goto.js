// LANDMARKS: every landmark of the three rides as a small picture, in the order one meets them. Left and right along a ride, up and down between the rides, Enter: the picture melts and one rides on right there. With a mouse: the wheel, a drag or the small arrows.
//   const goto = new Goto({leave, go})     goto.open(id of where one is)     goto.key(code) -> true     goto.on
import './pages.css';
import {LANDMARKS} from '../rules/landmarks.js';
import {cap, icon, recap, hand} from './glyphs.js';
export class Goto {
  constructor({leave = () => {}, go = () => {}} = {}) {
    this.on = false; this.leave = leave; this.go = go; this.row = 0; this.at = LANDMARKS.map(() => 0); const e = this.el = document.createElement('div'); e.id = 'goto'; e.className = 'page'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Landmarks');
    e.innerHTML = `<div class="sheet"><header><h2>Landmarks</h2><button type="button" class="leave" tabindex="-1">Back${cap('pause', 'arrows')}</button></header>${LANDMARKS.map((r, i) => `<section data-row="${i}"><h3>${icon(r.icon)}${r.name}</h3><div class="strip">${r.list.map((m, k) => `<button type="button" data-k="${k}"><img alt="" loading="lazy" data-src="./marks/${m.id}.jpg"><span>${m.name}</span></button>`).join('')}</div>${['back', ''].map(way => `<button type="button" class="way ${way}" tabindex="-1" aria-hidden="true">${icon('chevron')}</button>`).join('')}</section>`).join('')}</div>`; document.body.append(e);
    this.strips = [...e.querySelectorAll('.strip')]; for (const s of this.strips) this.slides(s); addEventListener('resize', () => this.edges());
    e.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.classList.contains('leave')) return this.close(); if (b.classList.contains('way')) return this.roll(b.closest('section').querySelector('.strip'), b.classList.contains('back') ? -.8 : .8); this.pick(+b.closest('section').dataset.row, +b.dataset.k); });
    e.addEventListener('pointermove', ev => { if (ev.pointerType === 'touch') return; const b = ev.target.closest('.strip button'); if (b && document.activeElement !== b) { this.row = +b.closest('section').dataset.row; this.at[this.row] = +b.dataset.k; b.focus({preventScroll: true}); } });
    for (const i of e.querySelectorAll('img')) i.addEventListener('error', () => i.classList.add('none'));
  }
  open(here = '') {
    this.on = true; recap(this.el, true); for (const i of this.el.querySelectorAll('img[data-src]')) { i.src = i.dataset.src; i.removeAttribute('data-src'); }
    this.el.querySelectorAll('.here').forEach(b => b.classList.remove('here')); LANDMARKS.forEach((r, i) => { const k = r.list.findIndex(m => m.id === here); if (k >= 0) { this.row = i; this.at[i] = k; this.button(i, k).classList.add('here'); } }); this.el.classList.add('on'); this.el.scrollTop = 0; for (let i = 0; i < LANDMARKS.length; i++) this.center(i, 'instant'); this.focus('instant'); this.edges();
  }
  close() { this.on = false; this.el.classList.remove('on'); document.activeElement?.blur?.(); this.leave(); }
  /** a row under an ordinary mouse, which has no way sideways: the wheel moves it, and so does the mouse with its button held; that is no click then. Fingers and trackpads have a way of their own */
  slides(s) {
    let from = null, to = 0, at = -1e4; s.addEventListener('scroll', () => this.edges([s]), {passive: true});
    s.addEventListener('wheel', ev => {
      const {deltaX: x, deltaY: y} = ev, p = this.el, most = s.scrollWidth - s.clientWidth; if (ev.ctrlKey || Math.abs(x) >= Math.abs(y) || (y > 0 ? p.scrollTop < p.scrollHeight - p.clientHeight - 2 : p.scrollTop > 2)) return;   // in a low window the page itself moves first
      if (ev.timeStamp - at > 250) to = s.scrollLeft; at = ev.timeStamp; const was = to; to = Math.max(0, Math.min(most, to + y * (ev.deltaMode ? 40 : 1))); if (to === was) return; ev.preventDefault(); s.scrollTo({left: to, behavior: Math.abs(y) < 40 && !ev.deltaMode ? 'instant' : 'smooth'}); }, {passive: false});
    s.addEventListener('pointerdown', ev => { from = ev.pointerType === 'mouse' && ev.button === 0 ? {x: ev.clientX, left: s.scrollLeft, far: false} : null; });
    s.addEventListener('pointermove', ev => { if (!from || !ev.buttons) return; const d = ev.clientX - from.x; if (!from.far) { if (Math.abs(d) < 6) return; from.far = true; s.setPointerCapture(ev.pointerId); s.classList.add('drag'); } s.scrollLeft = from.left - d; });
    for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => s.classList.remove('drag')); s.addEventListener('dragstart', ev => ev.preventDefault()); s.addEventListener('click', ev => { if (from?.far) ev.stopPropagation(); from = null; }, true);
  }
  /** on by a good part of what one sees */
  roll(s, k) { s.scrollBy({left: s.clientWidth * k, behavior: 'smooth'}); }
  /** how far each row fades out at its ends: as far as there is more */
  edges(rows = this.strips) { for (const s of rows) { const a = s.scrollLeft, b = s.scrollWidth - s.clientWidth - a, wide = s.clientWidth * .07, c = s.parentElement.classList; s.style.setProperty('--left', Math.min(a, wide) + 'px'); s.style.setProperty('--right', Math.max(0, Math.min(b, wide)) + 'px'); c.toggle('less', a > 8); c.toggle('more', b > 8); } }
  button(i, k) { return this.el.querySelector(`section[data-row="${i}"] button[data-k="${k}"]`); }
  center(i, behavior = 'smooth') { const b = this.button(i, this.at[i]), s = b.parentElement; s.scrollTo({left: b.offsetLeft - (s.clientWidth - b.clientWidth) / 2, behavior}); }
  focus(behavior) { const b = this.button(this.row, this.at[this.row]); if (hand.now === 'touch') return; b.focus({preventScroll: true}); this.center(this.row, behavior); const r = b.closest('section').getBoundingClientRect(), e = this.el, top = this.row ? 0 : e.scrollTop; if (r.bottom > e.clientHeight || r.top < 0 || top) e.scrollBy({top: this.row ? r.bottom > e.clientHeight ? r.bottom - e.clientHeight + 14 : r.top - 14 : -top, behavior: behavior ?? 'smooth'}); }   /* in a low window the page itself moves, too */
  pick(i, k) { const m = LANDMARKS[i].list[k]; this.on = false; this.el.classList.remove('on'); document.activeElement?.blur?.(); this.go(m); }
  key(code) {
    const n = LANDMARKS[this.row].list.length; if (/^(Escape|KeyP|Pad(pause|trick1))$/.test(code)) this.close(); else if (/^(ArrowRight|KeyD)$/.test(code)) { this.at[this.row] = Math.min(n - 1, this.at[this.row] + 1); this.focus(); } else if (/^(ArrowLeft|KeyA)$/.test(code)) { this.at[this.row] = Math.max(0, this.at[this.row] - 1); this.focus(); }
    else if (/^(ArrowDown|KeyS|Padless)$/.test(code)) { this.row = Math.min(LANDMARKS.length - 1, this.row + 1); this.focus(); } else if (/^(ArrowUp|KeyW|Padmore)$/.test(code)) { this.row = Math.max(0, this.row - 1); this.focus(); } else if (/^(Space|Enter|Padsink)$/.test(code)) this.pick(this.row, this.at[this.row]); else if (code === 'KeyM' || code === 'KeyF') return false; return true;
  }
}
