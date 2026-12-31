// THE DOOR: the menu stands there within a second, long before the city does. Whoever comes picks a ride, a rider and a sky, looks at the tricks or picks a landmark, while the rest is still loading behind it; the big button shows how far that is.
// Two ways on. The full version loads everything at once, whatever is picked, and the living picture then takes the place of the painted one. The light version (phones, older computers: shared/decide.js) carries one ride at a time: the one that is selected when the page comes up is loaded ahead, and begins when Ride is pressed. For another one, and for every next one, the page is opened anew, so that nothing of the last one stays in memory.
//   const door = new Door()          door.version({light})          door.load = where => ...: begins to load; where: {ride, at} or null for everything
//   main.js takes the parts over (door.start, door.keys, door.pages ...) and says door.opened() when the game is alive. door.wants: what was pressed before that
import {Start} from './start.js';
import {Screen} from './screen.js';
import {Keys} from './keys.js';
import {Touch} from './touch.js';
import {Moves} from './moves.js';
import {Goto} from './goto.js';
import {Pause} from './pause.js';
import {Scores} from './scores.js';
import {About} from './about.js';
import {memory, remember, EVENINGS} from './memory.js';
import {Mute} from './mute.js';
import './press.js';
import {CAREFUL, SAFARI} from '../shared/decide.js';
export const ORDER = ['street', 'sea', 'park'], NEXT = 'sunset.go', KINDS = ['board', 'wave', 'bike'];
/** the light version goes on through a new page: what it is to begin with. {ride, at: landmark or undefined, auto: without the menu} */
export const leaveWord = o => { try { sessionStorage.setItem(NEXT, JSON.stringify(o)); } catch { /* then the menu comes up */ } };
const name = s => s.toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase()).replace(/(\d)(St|Nd|Rd|Th)\b/g, (_, n, e) => n + e.toLowerCase());   // 31ST AVE -> 31st Ave
const word = () => { try { const o = JSON.parse(sessionStorage.getItem(NEXT)); sessionStorage.removeItem(NEXT); return o; } catch { return null; } };
export class Door {
  constructor() {
    this.light = null; this.wants = null; this.alive = false; this.load = () => {}; this.said = word(); this.screen = new Screen(); this.pages = {}; this.mute = new Mute({memory, remember, apply: () => this.pages.pause?.show(), say: off => this.screen.switched(off ? 'silent' : 'loud', off ? 'Sound off' : 'Sound on')});
    const at = () => Math.max(0, Math.min(2, memory.who));
    this.start = new Start({pick: (row, v) => { if (row === 'ride') memory.who = v; if (row === 'rider') memory.rider = v; if (row === 'sky') memory.sky = v; if (row === 'evening') memory.day = (memory.day + (v < 0 ? 4 : 1)) % 5; remember(); this.tell(); }, go: () => this.go({ride: ORDER[at()]}), places: () => this.goto.open(), scores: () => this.board.open(KINDS[at()]), list: () => this.moves.open(['board', 'wave', 'bike'][at()]), settings: () => this.pause.open({when: EVENINGS[memory.day], where: 'Sunset Ride', log: false, home: false, rolling: false, settings: true}), about: () => this.about.open()});
    // the pages behind the quiet links. They are made when somebody opens them for the first time
    const lazy = (name, make) => Object.defineProperty(this, name, {get: () => this.pages[name] ??= make()});
    lazy('moves', () => new Moves()); lazy('goto', () => new Goto({go: m => { memory.who = Math.max(0, ORDER.indexOf({east: 'park', hill: 'park'}[m.place] ?? m.place)); this.tell(); this.go({ride: ORDER[memory.who], at: {place: m.place, at: m.at, id: m.id}}); }}));
    lazy('board', () => new Scores(memory, () => {})); lazy('about', () => new About()); lazy('pause', () => new Pause({memory, remember, apply: () => this.mute.show(), go: what => { if (what === 'moves') return this.moves.open(KINDS[at()]); if (what === 'goto') return this.goto.open(); if (what === 'scores') return this.board.open(); if (what === 'cards') return; this.pause.close(); }}));
    this.keys = new Keys(() => {}, code => { for (const n of ['moves', 'goto', 'board', 'about', 'pause']) if (this.pages[n]?.on) return this.pages[n].key(code); if (this.start.on && this.start.key(code)) return true; if (code === 'KeyT') { this.moves.open(KINDS[at()]); return true; } if (code === 'Escape' && this.start.on) { this.start.links[3](); return true; } return false; });
    this.fingers = new Touch(this.keys);
    const poll = () => { if (this.alive) return; this.keys.poll(true); setTimeout(poll, 60); }; poll();
    this.screen.evening_(memory.day); if (this.said) { memory.who = Math.max(0, ORDER.indexOf(this.said.ride)); this.tell(); document.body.classList.remove('starting'); }   // on the way to the next ride: only the name and the bar
    else { document.getElementById('words').classList.remove('loading'); this.tell(); this.start.open(); this.screen.wait.also = (k, ms) => { this.at = [k]; this.start.busy(k, this.avenue(), ms, !!this.wants); }; const roll = () => { if (this.alive || this.ready) return; const w = this.avenue(); if (this.start.words && this.start.words !== w) { this.start.words = w; for (const e of document.querySelectorAll('#start .go .load small')) e.textContent = w; } setTimeout(roll, 150); }; roll(); }
  }
  /** the avenue the bar has reached at this moment */
  avenue() { const w = this.screen.wait; return name(w.roll?.children[Math.min(w.lines - 1, Math.floor(w.now * w.lines))]?.textContent ?? ''); }
  /** the menu shows what is chosen */
  tell() { this.screen.evening_(memory.day); this.start.set({rider: memory.rider, sky: memory.sky || (memory.day === 1 ? 'fog' : 'sunset'), ride: Math.max(0, Math.min(2, memory.who)), best: KINDS.map(k => memory.points[k]?.[0]?.v ?? 0), from: ['The start'], at: 0}); }
  /** which version it will be. The full one begins to load now, the light one when it knows the ride */
  version(v) { this.light = v.light; this.screen.wait.version(v.light && (SAFARI && !v.gl ? 'safari' : 'light')); if (!v.light) return this.load(null); if (!this.said && !this.wants && CAREFUL) return; const o = this.said ?? this.wants ?? {ride: ORDER[Math.max(0, Math.min(2, memory.who))]}; this.ahead = o.ride; if (this.said) this.wants = this.said; this.load(o); }
  go(o) {
    if (this.wants) return; this.wants = o; remember(); if (this.ahead && this.ahead !== o.ride) { leaveWord(o); return location.reload(); }   // another ride than the one that is being loaded
    if (this.begin) return this.begin(o); this.start.busy(this.at?.[0] ?? 0, this.avenue(), this.screen.wait.rest, true); if (this.light && !this.ahead) { this.ahead = o.ride; this.load(o); }
  }
  /** the light version is ready. What was pressed: known already, or this waits for it */
  picked() { this.ready = true; if (this.wants) return Promise.resolve(this.wants); this.start.busy(null); return new Promise(done => { this.begin = done; }); }
  /** the game is alive: from now on its own hands are on the menu */
  opened() { this.alive = true; this.screen.wait.also = null; /* the bar runs on to its end a moment later: without this the button would say 48th Ave for ever */ const w = this.wants; this.wants = null; this.start.busy?.(null); return w; }
}
