// SOUND OFF. A small round button in the lower right corner, there only while somebody moves a mouse: one click and everything is silent, music and sounds; one more and it is back. What is chosen is remembered (memory.set.mute).
//   const mute = new Mute({memory, remember, apply, say})     mute.set(true or false)     mute.show(): draws what is.   apply(): somebody clicked, the sound follows     say(off): a word about it
// While the mouse moves, the pointer shows, too (body.pointing, pages.css): on a ride it hides otherwise. A phone has no mouse and never sees any of this.
import {icon} from './glyphs.js';
const REST = 2600;   // ms after the last move
export class Mute {
  constructor({memory, remember, apply = () => {}, say = () => {}}) {
    this.m = memory; this.save = remember; this.apply = apply; this.say = say; this.t = 0; const b = this.el = document.createElement('button'); b.type = 'button'; b.id = 'mute'; b.tabIndex = -1; b.innerHTML = icon('loud') + icon('silent'); document.body.append(b); this.show();
    b.addEventListener('mousedown', e => e.preventDefault());   // it never takes the keys away from the ride: the next Space is a jump, not a click
    b.addEventListener('click', () => this.set(!this.m.set.mute));
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) this.wake(); }); document.documentElement.addEventListener('pointerleave', () => this.sleep());
  }
  wake() { clearTimeout(this.t); if (!this.up) { this.up = true; document.body.classList.add('pointing'); } this.t = setTimeout(() => this.sleep(), REST); }
  /** a pointer that rests on the button keeps it */
  sleep() { clearTimeout(this.t); if (this.el.matches(':hover')) { this.t = setTimeout(() => this.sleep(), REST); return; } this.up = false; document.body.classList.remove('pointing'); }
  set(off) { off = !!off; if (off === !!this.m.set.mute) return; this.m.set.mute = off; this.save(); this.show(); this.apply(); this.say(off); }
  show() { const off = !!this.m.set.mute, words = off ? 'Sound on' : 'Sound off'; this.el.classList.toggle('off', off); this.el.setAttribute('aria-label', words); this.el.title = words; }
}
