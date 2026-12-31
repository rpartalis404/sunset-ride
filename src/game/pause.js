// PAUSE: Esc or P. The world stands still behind frosted glass. On the left the ways on, on the right one card with every setting; the keys have a page of their own (moves.js).
//   const pause = new Pause({memory, remember, apply, go})     pause.open({when, where, log: true, settings: false})     pause.close()     pause.key(code) -> true if it was meant for this page     pause.on
import './pages.css';
import {seg, choose, cap, recap, hand} from './glyphs.js';
import {PUBLIC} from '../shared/online.js';
const WAYS = [['on', 'Continue', 'pause'], ['goto', 'Landmarks'], ['moves', 'Tricks and controls', 'tricks'], ['scores', 'High scores'], ['cards', 'Postcards'], ['log', 'Take a break'], ['next', 'Next ride'], ['home', 'Start screen']];
const SWITCH = [['fog', 'Fog'], ['tips', 'Tips'], ['names', 'Trick names'], ['score', 'Points'], ['calm', 'Calmer camera'], ['tap', 'Tap instead of hold'], ['share', 'Share rides and scores'], ['full', 'Full screen']], SIZES = [[1, 'A'], [1.25, 'A'], [1.5, 'A']];
const HTML = `<div class="sheet"><div class="way"><header><p></p><h2></h2></header><nav>${WAYS.map(([id, words, key]) => `<button type="button" data-go="${id}"><span>${words}</span>${key ? cap(key, 'arrows') : ''}</button>`).join('')}</nav></div>
<div class="glass set"><h3>Settings</h3><label data-item="music"><span>Music</span><input type="range" min="0" max="100" step="5" data-set="music"></label><label data-item="sound"><span>Sounds</span><input type="range" min="0" max="100" step="5" data-set="sound"></label>
${SWITCH.map(([id, words]) => `<button type="button" role="switch" data-set="${id}"><span>${words}</span><i></i></button>`).join('')}<div class="line" tabindex="-1" data-set="letters"><span>Text size</span>${seg('letters', 'Text size', SIZES, 'small')}</div><div class="line" tabindex="-1" data-set="version"><span>Picture</span>${seg('version', 'Picture', [['full', 'Full'], ['light', 'Light']], 'small two')}</div><p class="later">From the next start on</p></div>
<p class="credits">Map data © OpenStreetMap contributors, Open Database License (<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" tabindex="-1">openstreetmap.org/copyright</a>). City and County of San Francisco, DataSF. U.S. Geological Survey, 3DEP and NAIP. Terrain Tiles on AWS (Mapzen, Tilezen). Made with three.js and the typeface Overpass. The band plays recordings of real instruments that are free to use; their players are named in band/CREDITS.txt. The shops along the way have nothing to do with this game. The code is open: <a href="https://github.com/rpartalis404/sunset-ride" target="_blank" rel="noopener" tabindex="-1">github.com/rpartalis404/sunset-ride</a>. Settings, postcards and your own scores stay in this browser. At sunsetride.online visits, rides and the site you came from are counted, without names or anything that recognizes you; \u201cShare rides and scores\u201d turns the counting of rides off. The list of high scores shows only what you type there.</p></div>`;
// the full or the light version (shared/decide.js). What somebody picks here counts from the next start on; nothing kept means: what this device got by itself
const KEEP = 'sunset.version', got = () => globalThis.window?.__device?.light ? 'light' : 'full', version = () => { try { return localStorage.getItem(KEEP) || got(); } catch { return got(); } };
export class Pause {
  constructor({memory, remember, apply, go}) {
    this.m = memory; this.save = remember; this.apply = apply; this.go = go; this.on = false; const e = this.el = document.createElement('div'); e.id = 'pause'; e.className = 'page'; e.innerHTML = HTML; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Pause'); document.body.append(e);
    e.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.go) this.go(b.dataset.go); else if (b.dataset.v) { if (b.closest('[data-set=version]')) this.flip('version', b.dataset.v === 'light'); else { this.m.set.letters = +b.dataset.v; this.done(); } } else if (b.dataset.set) this.flip(b.dataset.set); });
    e.addEventListener('input', ev => { const k = ev.target.dataset.set; if (k) { this.m.set[k] = ev.target.value / 80; this.m.set.mute = false; this.done(); } });   /* whoever moves a slider wants to hear it */
    e.addEventListener('pointermove', ev => { if (ev.pointerType === 'touch') return; const b = ev.target.closest('nav button, .set > *:not(h3)'), to = b?.querySelector('input') ?? b; if (to && document.activeElement !== to) to.focus({preventScroll: true}); }); document.addEventListener('fullscreenchange', () => this.show()); this.done(false);
  }
  done(keep = true) { const s = this.m.set; document.documentElement.style.setProperty('--letters', s.letters); this.apply(s); this.show(); if (keep) this.save(); }
  show() {
    const s = this.m.set, q = k => this.el.querySelector(`[data-set=${k}]`); for (const k of ['music', 'sound']) { q(k).value = s[k] * 80; q(k).style.setProperty('--at', s[k] * .8); q(k).closest('label').classList.toggle('silent', !!s.mute); }
    for (const [k] of SWITCH) q(k).setAttribute('aria-checked', k === 'full' ? !!document.fullscreenElement : k === 'fog' ? !!this.fog : !!s[k]); q('full').classList.toggle('none', hand.now === 'touch' && !document.fullscreenEnabled); q('share').classList.toggle('none', !PUBLIC); q('fog').classList.toggle('none', hand.now !== 'touch' || this.fog === undefined);   /* a phone has no key for the fog, and an iPhone knows no full screen */ choose(q('letters').querySelector('.seg'), s.letters); choose(q('version').querySelector('.seg'), version()); this.el.querySelector('.later').classList.toggle('none', version() === got());
  }
  /** v: on or off; without it the other way round */
  flip(k, v) {
    if (k === 'version') { const to = v === undefined ? version() !== 'light' : v; try { localStorage.setItem(KEEP, to ? 'light' : 'full'); } catch { /* a private window */ } return this.show(); }
    if (k === 'fog') { if (v === !!this.fog) return; this.fog = !this.fog; this.go('fog'); return this.show(); }
    if (k === 'full') { if (document.fullscreenElement) { if (v !== true) document.exitFullscreen(); } else if (v !== false) document.documentElement.requestFullscreen?.({navigationUI: 'hide'}).then(() => navigator.keyboard?.lock?.(['Escape']).catch(() => {})).catch(() => {}); return; }
    const s = this.m.set; if (k === 'letters') { const i = SIZES.findIndex(z => z[0] === s.letters), n = v === undefined ? (i + 1) % 3 : Math.max(0, Math.min(2, i + (v ? 1 : -1))); s.letters = SIZES[n][0]; } else s[k] = v ?? !s[k]; this.done();
  }
  open({when, where, log = true, home = true, rolling = true, settings = false, fog} = {}) {
    this.on = true; this.fog = fog; this.show(); recap(this.el, true); const e = this.el, hide = (k, v) => e.querySelector(`[data-go=${k}]`).classList.toggle('none', v); e.querySelector('header p').textContent = when; e.querySelector('header h2').textContent = where; hide('log', !log); hide('home', !home); hide('next', !home);
    e.querySelector('[data-go=on] span').textContent = rolling ? 'Continue' : 'Back'; e.scrollTop = 0; e.classList.add('on'); if (hand.now === 'touch') { if (settings && e.querySelector('.set').offsetTop > e.clientHeight * .6) e.scrollTop = e.querySelector('.set').offsetTop - 70; return; } (settings ? this.sets() : this.list())[0].focus({preventScroll: true});
  }
  close() { this.on = false; this.el.classList.remove('on'); document.activeElement?.blur?.(); }
  list() { return [...this.el.querySelectorAll('nav button:not(.none)')]; }
  sets() { return [...this.el.querySelectorAll('[data-set]:not(.none)')]; }
  key(code) {
    const l = this.list(), r = this.sets(), a = document.activeElement, right = r.includes(a), col = right ? r : l, i = Math.max(0, col.indexOf(a)), at = col[i], to = e => { e?.focus({preventScroll: true}); e?.scrollIntoView({block: 'nearest'}); };
    if (/^(Escape|KeyP|Pad(pause|trick1))$/.test(code)) this.go('on'); else if (/^(KeyT|Padtricks)$/.test(code)) this.go('moves'); else if (/^(ArrowDown|KeyS)$/.test(code)) to(col[Math.min(col.length - 1, i + 1)]); else if (/^(ArrowUp|KeyW)$/.test(code)) to(col[Math.max(0, i - 1)]);
    else if (/^(ArrowLeft|KeyA|ArrowRight|KeyD)$/.test(code)) {
      const d = /Left|KeyA/.test(code) ? -1 : 1; if (!right) { if (d > 0) to(r[Math.min(i, r.length - 1)]); }
      else if (at.type === 'range') { if (d < 0 && +at.value === 0) to(l[Math.min(i, l.length - 1)]); else { at.value = +at.value + d * 5; at.dispatchEvent(new Event('input', {bubbles: true})); } }
      else { const k = at.dataset.set, first = k === 'letters' ? this.m.set.letters === 1 : k === 'version' ? version() === 'full' : at.getAttribute('aria-checked') !== 'true'; if (d < 0 && first) to(l[Math.min(i, l.length - 1)]); else this.flip(k, d > 0); }
    } else if (/^(Space|Enter|Padsink)$/.test(code)) { if (/^(letters|version)$/.test(at?.dataset.set)) this.flip(at.dataset.set); else if (at?.type !== 'range') at?.click(); } else if (code === 'KeyM' || code === 'KeyF') return false; return true;
  }
}
