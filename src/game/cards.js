// THE POSTCARDS: front the picture, on the back the place, the evening and one true sentence, with two small links.
import './pages.css';
import {box} from './pictures.js';
import {EVENINGS} from './memory.js';
import {realSpot} from '../shared/earth.js';
import {cap, hand} from './glyphs.js';
/** a phone keeps pictures through its own sheet (Photos, Messages); a computer downloads the file */
const share = (ev, c) => { if (hand.now !== 'touch' || !navigator.canShare) return; const f = new File([c.jpg], `sunset-ride-${c.id}.jpg`, {type: 'image/jpeg'}); if (!navigator.canShare({files: [f]})) return; ev.preventDefault(); navigator.share({files: [f]}).catch(() => {}); };
export class Cards {
  constructor(leave) { this.leave = leave; this.on = false; this.urls = []; const e = this.el = document.createElement('div'); e.id = 'cards'; e.className = 'page'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Postcards'); document.body.append(e); }
  async open() {
    this.on = true; const list = await box.all().catch(() => []), e = this.el; for (const u of this.urls.splice(0)) URL.revokeObjectURL(u);
    e.innerHTML = `<div class="sheet"><h2>Postcards</h2><div class="rack"></div><button class="leave">Done${hand.now === 'touch' ? '' : cap('pause')}</button></div>`; const rack = e.querySelector('.rack');
    if (!list.length) rack.outerHTML = `<p class="empty">None yet. ${hand.now === 'touch' ? 'Tap' : 'Press'} ${cap('picture')} on a ride to take a picture. When the sun has gone down, keep the one you like best.</p>`;
    for (const c of list.reverse()) {
      const u = URL.createObjectURL(c.jpg), p = document.createElement('div'); this.urls.push(u); p.className = 'post'; p.innerHTML = '<div class="turn"><button class="front"><img alt=""></button><div class="rear"><div><h3></h3><p class="day"></p></div><p class="fact"></p><div class="links"><a class="save">Save the picture</a><a class="spot" target="_blank" rel="noopener noreferrer">See the real spot</a><button class="over">Turn over</button></div></div></div>';
      const q = s => p.querySelector(s); q('img').src = u; q('img').alt = `Your picture: ${c.name}`; q('h3').textContent = c.name; q('.day').textContent = EVENINGS[c.day] ?? ''; q('.fact').textContent = c.fact; Object.assign(q('.save'), {href: u, download: `sunset-ride-${c.id}.jpg`}); q('.save').addEventListener('click', ev => share(ev, c)); q('.spot').href = realSpot(c.x, c.z);
      const turn = b => { p.classList.toggle('back', b); q('.front').tabIndex = b ? -1 : 0; for (const l of p.querySelectorAll('.links > *')) l.tabIndex = b ? 0 : -1; if (hand.now !== 'touch') (b ? q('.save') : q('.front')).focus({preventScroll: true}); }; q('.front').addEventListener('click', () => turn(true)); q('.over').addEventListener('click', () => turn(false)); for (const l of p.querySelectorAll('.links > *')) l.tabIndex = -1; rack.append(p);
    }
    e.querySelector('.leave').addEventListener('click', () => this.close()); e.scrollTop = 0; e.classList.add('on'); if (hand.now !== 'touch') this.list()[0]?.focus({preventScroll: true});
  }
  close() { this.on = false; this.el.classList.remove('on'); this.leave(); }
  list() { return [...this.el.querySelectorAll('button, a')].filter(b => b.tabIndex >= 0); }
  key(code) {
    const l = this.list(), i = l.indexOf(document.activeElement), move = d => { const b = l[(Math.max(0, i) + d + l.length) % l.length]; b?.focus({preventScroll: true}); b?.scrollIntoView({block: 'nearest', behavior: 'smooth'}); };
    if (/^(Escape|KeyP|Pad(pause|trick1))$/.test(code)) this.close(); else if (/^(ArrowDown|ArrowRight|KeyS|KeyD|Padless)$/.test(code)) move(1); else if (/^(ArrowUp|ArrowLeft|KeyW|KeyA|Padmore)$/.test(code)) move(-1); else if (/^(Space|Enter|Padsink)$/.test(code)) l[i]?.click(); return true;
  }
}
