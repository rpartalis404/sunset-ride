// A NAME FOR THE LIST. Anybody may type anything, and everybody reads it: so no insults (npm: obscenity, it also reads "1337" and s p a c e d spelling), no links, no telephone numbers, nothing invisible, at most sixteen characters.
//   nameOf('  Judah Jo ') -> {name: 'Judah Jo'}  or  {no: 'empty' | 'link' | 'number' | 'rude'}
import {RegExpMatcher, englishDataset, englishRecommendedTransformers} from 'obscenity';
export const LONG = 16;
const rude = new RegExpMatcher({...englishDataset.build(), ...englishRecommendedTransformers}), cut = new Intl.Segmenter('en', {granularity: 'grapheme'});
export function nameOf(text) {
  let s = String(text ?? '').slice(0, 200).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}\u00AD\u034F\u115F\u1160\u3164\uFFA0]/gu, c => c === '\u200D' ? c : '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();   // (the joiner stays: it holds a family of faces together)
  s = [...cut.segment(s)].slice(0, LONG).map(q => q.segment).join('').trim(); if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(s)) return {no: 'empty'};
  if (/[@<>\\/]|https?|www\b|\p{L}\.\p{L}{2,}/iu.test(s)) return {no: 'link'}; if (/\d[\d\s().+-]{5,}\d/.test(s)) return {no: 'number'};
  return rude.hasMatch(s) || rude.hasMatch(s.replace(/[^\p{L}\p{N}]/gu, '')) ? {no: 'rude'} : {name: s};
}
