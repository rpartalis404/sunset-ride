// TRICKS AND CONTROLS: the four things your hands do, and every trick with its button, one ride at a time, made from the one table the rides use themselves (rules/tricks.js). T opens it anywhere.
//   const moves = new Moves({leave})     moves.open('board' | 'bike' | 'wave')     moves.key(code) -> true     moves.on
//   const names = new Names()            names.update(dt, news, ride) -> 'Kickflip + Indy' while it is fresh, else ''
import './pages.css';
import {TRICKS, THUMB, SLIDES} from '../rules/tricks.js';
import {POINTS} from '../rules/score.js';
import {seg, choose, cap, caps, hand, recap} from './glyphs.js';
const RIDES = [['board', 'Skate', 'skate'], ['wave', 'Surf', 'surf'], ['bike', 'Bike', 'bike']];
// what the hands do: keys, the word, one more thing worth knowing
const LAND = [['left right', 'Steer', 'Spins you in the air'], ['sink', 'Hold, let go to jump', 'Longer jumps higher'], ['more', 'Go faster', 'Hold it down'], ['less', 'Slow down', 'Hold it to stop and sit']];
const BASICS = {board: LAND, bike: LAND, wave: [['left right', 'Down and up the wave', 'Turns you in the air'], ['sink', 'Hold to drop, let go to fly', 'Longer flies higher'], ['more', 'Race ahead', 'Paddles on between waves'], ['less', 'Wait for the wave', 'It closes over you']]};
// how tricks work, in two lines: the second one names three that flow into each other (LAP in rules/tricks.js)
const WORKS = 'A trick counts once it is done. Harder ones take longer, bring more, and need a higher jump. ', FLOWS = {board: 'Kickflip, Indy and Melon', bike: 'Barspin, Can-can and Tabletop', wave: 'Slob grab and Air reverse'}, works = k => `${WORKS}<span>${FLOWS[k]} go well together.</span><br>`;
const NOTE = {board: 'Jump beside a curb, a wall or a bench and you slide on it. For the roof of a parked car, hold {sink} longer and steer at it. Tricks work behind the cargo bike and down the long stairs too.', bike: 'Jump beside a log, a wall or a wooden rail and you ride along on it. The waves of the trail throw you high on their own. Hold {sink} in the air for an easy trick.', wave: 'Hold the key for the floater or the tail slide and you ride on along the edge of the wave. Inside the hollow wave, hold {sink} to run your hand along the wall.'};
// the same for two thumbs (touch.js): what they do, and one card for every direction of a swipe, from the quick trick to the big one
const THUMBS = {board: [['left right', 'Slide to lean', 'Left thumb. Spins you in the air'], ['more', 'Slide up: faster', 'Down: slower. Hold it there to sit'], ['sink', 'Hold, let go to jump', 'Right thumb. Longer jumps higher'], ['trick0 trick1 trick2 trick3', 'Swipe: a trick', 'Hold first for a bigger one']],
  wave: [['left right', 'Down and up the wave', 'Left thumb. Turns you in the air'], ['more', 'Slide up: race ahead', 'Down: wait for the wave'], ['sink', 'Hold to drop, let go to fly', 'Right thumb. Longer flies higher'], ['trick0 trick1 trick2 trick3', 'Swipe: a trick', 'Hold first: above the wave']]}; THUMBS.bike = THUMBS.board;
const SAYS = {board: 'Two tricks in one jump multiply. So does landing on a rail, a wall or a bench: when the ring under your thumb lights up, let go or swipe.', bike: 'Two tricks in one jump multiply. So does landing on a log, a wall or a rail: when the ring under your thumb lights up, let go or swipe.', wave: 'Two tricks in one jump multiply. Ride high, swipe up and keep the thumb down: you slide along the lip. Let go to fly, and the combo goes on.'};
/** what a trick brings by itself, small behind its name */
const worth = (kind, id) => { const p = POINTS[kind === 'air' ? 'wave' : kind]?.[id]; return p ? `<i>${p.toLocaleString('en-US')}</i>` : ''; };
const named = (kind, id) => { const t = TRICKS[kind].find(t => t.id === id); return t ? t.name + worth(kind, id) : ''; }, LOAD = {mid: '<i class="load mid"></i>', big: '<i class="load big"></i>'}, card = (b, main, more) => `<div class="glass">${cap('trick' + b)}<b>${main}</b>${more.map(([k, n]) => `<p>${LOAD[k] ?? `<small>${k}</small>`}${n}</p>`).join('')}</div>`, four = (name, f) => `${name ? `<h3>${name}</h3>` : ''}<div class="swipes">${[0, 1, 2, 3].map(f).join('')}</div>`;
const legend = `<p class="legend"><span>${LOAD.mid}hold, then swipe</span><span>${LOAD.big}hold longer</span></p>`;
const swipes = (name, kind) => four(name, b => { const [s, m, l] = THUMB[kind][b].map(id => named(kind, id)); return card(b, s, [...(m !== s ? [['mid', m]] : []), ...(l !== m ? [['big', l]] : [])]); });
const FACE = [['Snap', [['at the lip', 'Floater']]], ['Soul arch', [['far ahead', 'Hang five']]], ['Surface 360', []], ['Cutback', []]];
const LISTS = {board: () => legend + swipes('', 'board'), bike: () => legend + swipes('', 'bike'), wave: () => four('On the wave: swipe', b => card(b, ...FACE[b])) + swipes('Above it: hold, then swipe', 'air') + legend};
const REST = [['look', 'Look around'], ['picture', 'Take a picture'], ['fog', 'Fog'], ['music', 'Music'], ['tricks', 'This page'], ['pause click', 'Pause']];
const matrix = (name, kind, edges, list = TRICKS[kind]) => `<table><tr><th>${name}</th><th>On its own</th><th>with ${cap('left')}</th><th>with ${cap('right')}</th><th>${cap('more')} first</th>${edges ? `<th>On an edge${edges.some(s => s.dir) ? `<small> with ${cap('left')}${cap('right')}</small>` : ''}</th>` : ''}</tr>${[0, 1, 2, 3].filter(b => list.some(t => t.b === b)).map(b => `<tr><th scope="row">${cap('trick' + b)}</th>${['', 'left', 'right', 'up'].map(d => { const at = q => list.find(t => t.b === b && t.dir === q), t = at(d); return `<td>${!t || d && t.name === at('')?.name ? '' : t.name + worth(kind, t.id)}</td>`; }).join('')}${edges ? `<td>${edges.filter(s => s.b === b).map(s => s.dir ? `<small>${s.name}</small>` : s.name).join('')}</td>` : ''}</tr>`).join('')}</table>`;
const TABLE = {board: () => matrix('Tricks', 'board', SLIDES.board), bike: () => matrix('Tricks', 'bike', SLIDES.bike.map(s => s.id === 'ride' ? {...s, name: 'Ride on top'} : s)), wave: () => matrix('On the wave', 'wave') + matrix('In the air', 'air')};
export class Moves {
  constructor({leave = () => {}} = {}) {
    this.on = false; this.leave = leave; this.ride = ''; const e = this.el = document.createElement('div'); e.id = 'moves'; e.className = 'page'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Tricks and controls');
    e.innerHTML = `<div class="sheet"><header><h2>Tricks and controls</h2>${seg('kind', 'Ride', RIDES, 'now')}</header><div class="basics"></div><p class="note"></p><div class="glass grid"></div><footer><p class="rest"></p><p class="also"></p><button type="button" class="leave" tabindex="-1">Done${cap('pause', 'arrows')}</button></footer></div>`; document.body.append(e);
    e.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.v) this.show(b.dataset.v); else this.close(); });
  }
  show(ride) {
    if ([...(navigator.getGamepads?.() ?? [])].some(p => p?.connected) && hand.now !== 'letters') hand.now = 'pad'; const e = this.el, q = s => e.querySelector(s); this.ride = ride; choose(q('.seg'), ride); recap(q('footer'));
    e.classList.toggle('thumbs', hand.now === 'touch'); if (hand.now === 'touch') {
      q('.basics').innerHTML = THUMBS[ride].map(([k, words, more]) => `<div class="glass"><span>${caps(k)}</span><b>${words}</b><p>${more}</p></div>`).join(''); q('.note').innerHTML = works(ride) + SAYS[ride]; q('.grid').className = 'grid ' + ride; q('.grid').innerHTML = LISTS[ride]();
      q('.rest').innerHTML = `<span>${cap('picture')}Take a picture. Hold it: time almost stands still, slide to swing around</span><span>${cap('look')}Drag in the sky: look around</span>`; q('.also').textContent = 'Or just watch: the ride goes on by itself. A keyboard or a controller works too.'; return;
    }
    q('.basics').innerHTML = BASICS[ride].map(([k, words, more]) => `<div class="glass"><span>${caps(k)}</span><b>${words}</b><p>${more}</p></div>`).join(''); q('.note').innerHTML = works(ride) + NOTE[ride].replace(/\{(\w+)\}/g, (_, k) => cap(k)); q('.grid').innerHTML = TABLE[ride](); q('.grid').className = 'glass grid ' + ride;
    q('.rest').innerHTML = REST.map(([k, words]) => `<span>${caps(hand.now === 'pad' ? k.split(' ')[0] : k)}${words}</span>`).join(''); q('.also').innerHTML = hand.now === 'pad' ? 'The keyboard works at the same time.' : hand.now === 'letters' ? 'The arrow keys work like A, D and W, and Z X C V like J K L I. A controller works too.' : 'A, D and W work like the arrow keys, and J K L I like Z X C V. A controller works too.';
  }
  open(ride = 'board') { this.on = true; this.show(ride); this.el.scrollTop = 0; this.el.classList.add('on'); }
  close() { this.on = false; this.el.classList.remove('on'); document.activeElement?.blur?.(); this.leave(); }
  key(code) {
    const i = RIDES.findIndex(r => r[0] === this.ride), step = d => this.show(RIDES[(i + d + 3) % 3][0]);
    if (/^(ArrowRight|KeyD|Tab)$/.test(code)) step(1); else if (/^(ArrowLeft|KeyA)$/.test(code)) step(-1); else if (/^(ArrowDown|KeyS)$/.test(code)) this.el.scrollBy({top: innerHeight * .4, behavior: 'smooth'}); else if (/^(ArrowUp|KeyW)$/.test(code)) this.el.scrollBy({top: -innerHeight * .4, behavior: 'smooth'}); else if (/^(Escape|KeyT|KeyP|Space|Enter|Pad(sink|pause|tricks|trick1))$/.test(code)) this.close(); return true;
  }
}
/* ---- the name of what you do, small, below the rider. One jump is one line: Kickflip + Indy. While a trick still runs its name is only faint (now): it counts when it is done. Without the ground in between, over an edge or out of the hollow wave, the line goes on ---- */
const FRESH = 1.5, MOST = 4, TURNS = new Set(Object.values(TRICKS).flat().filter(t => t.whole?.[0]).map(t => t.name));   // these turn the rider themselves: no "360" after them
export class Names {
  constructor() { this.reset(); }
  reset() { this.list = []; this.t = 9; this.next = true; this.rail = false; this.text = this.now = ''; }
  /** the ground was there since the last one: this begins a line of its own */
  fresh() { if (this.next) { this.list.length = 0; this.rail = false; } this.next = false; this.t = 0; }
  put(s) { this.fresh(); if (this.list.at(-1) !== s) this.list.push(s); if (this.list.length > MOST) this.list.shift(); }
  update(dt, news, ride) {
    this.t += dt; const up = !!ride.air || ride.mode === 'slide' || !!ride.slides || ride.hollow > 0, sea = ride.kind === 'surf'; if (sea && !up && this.t > .25) this.next = true;   // on the face of the wave every turn stands for itself
    for (const n of news) {
      if (n.what === 'style' && n.label && !n.slide && !/^(whip|hand)$/.test(n.name)) { this.fresh(); this.now = n.label; }
      else if (n.what === 'style name' && n.label) this.now = n.label;          // Space held on: the flip has become a grab
      else if (n.what === 'did') { this.now = ''; this.rail = false; if (n.label) this.put(n.label); }
      else if (n.what === 'style' && n.slide && n.label && this.rail) { this.fresh(); this.list[this.list.length - 1] = n.label; }   // the same edge in another way: the name changes, no new one
      else if ((n.what === 'style' || n.what === 'slide') && n.label) { this.put(n.label); this.rail = n.what === 'slide'; }
      else if (n.what === 'land') { const half = Math.round(Math.abs(n.spin ?? 0) / 180) * 180; if (half && !this.list.some(s => TURNS.has(s))) this.put(String(half)); if (this.list.length) this.t = Math.min(this.t, FRESH * .35); if (!n.edge && ride.mode !== 'slide') this.next = true; }
      else if (n.what === 'cut') this.now = ''; else if (n.what === 'stumble') { this.list.length = 0; this.now = ''; }
    }
    if (this.t > FRESH && !this.now && ride.mode !== 'slide' && !ride.slides) this.list.length = 0; this.text = this.list.join(' + '); return this.text || this.now;
  }
}
