// A BREATH FOR THE PAGE between two pieces of hard work: the browser shows the picture, moves the bar, listens to the keys.
// Many people open a link in a tab behind, or look at something else while a page loads. A hidden page draws no pictures, so whoever waits for the next one there waits until somebody looks, and its clocks tick only once a second. So there the next turn comes by a message, which no browser slows down, and they come back to a finished start screen.
//   unseen.turn   what has to be done before every hidden turn (picture.js: wait for the graphics chip, begin a new picture by hand)
const door = new MessageChannel(), line = []; door.port1.onmessage = () => line.shift()?.();
export const unseen = {turn: null};
const turn = async () => { await new Promise(r => { line.push(r); door.port2.postMessage(0); }); await unseen.turn?.(); };
export const breathe = () => document.hidden ? turn() : new Promise(r => { const go = () => { document.removeEventListener('visibilitychange', go); r(document.hidden ? unseen.turn?.() : undefined); }; document.addEventListener('visibilitychange', go); requestAnimationFrame(() => setTimeout(go)); });
