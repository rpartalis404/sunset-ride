// WHAT THE GAME REMEMBERS between two visits: the evening, whom you met, which moments you found, which tips you no longer need, your settings. Only in this browser, nothing leaves the Mac.
const Q = new URLSearchParams(globalThis.location?.search ?? '');   // (no three.js here: the door needs this file, too)
const KEY = 'sunset-ride', fresh = () => ({day: 0, who: 0, rider: 'guy', sky: '', rides: 0, learned: {}, met: {}, found: {}, kept: [], scores: {}, points: {}, set: {tips: true, names: true, score: true, calm: false, tap: false, letters: 1, music: 1, sound: 1}, tune: {}});
// points: the best five of each ride. (scores: those from before the evening of December 26, when a combo went on after every landing; they cannot be compared with today's, so they only lie here)
const tests = Q.has('manual') && !Q.has('keep');   // the test door always starts like a first visit
export const memory = (() => { const m = fresh(); if (tests || Q.has('fresh')) return m; try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}'); for (const k in m) if (o[k] !== undefined && typeof o[k] === typeof m[k]) m[k] = m[k] && typeof m[k] === 'object' && !Array.isArray(m[k]) ? {...m[k], ...o[k]} : o[k]; } catch {} return m; })();
export const remember = () => { if (tests) return; try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch {} };
export const EVENINGS = ['Monday, September 21', 'Tuesday, September 22', 'Wednesday, September 23', 'Thursday, September 24', 'Friday, September 25'];
