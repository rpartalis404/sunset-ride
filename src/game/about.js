// ABOUT: who made this, and why. The words are the maker's own; one page, nothing to press but the way back.
//   const about = new About({leave})     about.open()     about.close()     about.key(code) -> true     about.on
import './pages.css';
import {cap, recap} from './glyphs.js';
export class About {
  constructor({leave = () => {}} = {}) {
    this.on = false; this.leave = leave; const e = this.el = document.createElement('div'); e.id = 'about'; e.className = 'page'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'About');
    e.innerHTML = `<div class="sheet"><header><h2>About</h2><button type="button" class="leave" tabindex="-1">Back${cap('pause', 'arrows')}</button></header><div class="words"><p class="who">My name is Rory Partalis.</p><p>I built this to highlight the beauty of my neighborhood, the Outer Sunset in San Francisco, and to give me a relaxing and easy, but still fun and beautiful game to play.</p><p>Thank you to my daughter, my dedicated game tester.</p></div></div>`; document.body.append(e);
    e.addEventListener('click', ev => { if (ev.target.closest('.leave')) this.close(); });
  }
  open() { this.on = true; recap(this.el, true); this.el.classList.add('on'); this.el.scrollTop = 0; }
  close() { this.on = false; this.el.classList.remove('on'); document.activeElement?.blur?.(); this.leave(); }
  key(code) { if (/^(Escape|KeyP|Space|Enter|Backspace|Pad(sink|pause|trick1))$/.test(code)) this.close(); else if (code === 'KeyM' || code === 'KeyF') return false; return true; }
}
