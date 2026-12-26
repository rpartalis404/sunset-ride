// A BREATH FOR THE PAGE between two pieces of hard work: the browser shows the picture, moves the bar, listens to the keys.
// Many people open a link in a tab behind, or look at something else while a page loads. A hidden page draws no pictures, so whoever waits for the next one there waits until somebody looks, and its clocks tick only once a second. So there the next turn comes by a message, which no browser slows down, and they come back to a finished start screen.
// Not every hidden page knows that it is one. If no picture comes for a fifth of a second although the page has nothing else to do, it counts as hidden until the next one comes.
//   unseen.turn   what has to be done before every hidden turn (picture.js: wait for the graphics chip, begin a new picture by hand)
const door = new MessageChannel(), line = []; let asleep = false; door.port1.onmessage = () => line.shift()?.(); door.port1.unref?.();   // (in Node an open port would keep a script from ending)
export const unseen = {turn: null};
const turn = async () => { await new Promise(r => { line.push(r); door.port2.postMessage(0); }); await unseen.turn?.(); };
export const breathe = () => document.hidden || asleep ? turn() : new Promise(r => {
  let over = false; const go = seen => { if (over) return; over = true; document.removeEventListener('visibilitychange', away); r(seen ? undefined : unseen.turn?.()); }, away = () => go(false);
  document.addEventListener('visibilitychange', away); requestAnimationFrame(() => { asleep = false; setTimeout(() => go(true)); });
  setTimeout(() => setTimeout(() => { if (!over) asleep = true; go(false); }, 80), 120);   // two in a row: after a long piece of work the first one is overdue at once, and the picture shall have its chance before the second
});
