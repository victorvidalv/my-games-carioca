// Lo que sólo nota Tessa cuando es la pareja, los sábados y en la llamada: reacciona a casi todo lo que hace quien juega y, si la mesa lleva un rato callada, conversa. Es el formato de js/talk/scenes.js.
// Sus frases están en js/tessa/table-lines.js y partner.js, con el mismo id, porque se oyen. Cuánto habla lo dice su voz, en partner.js.
import { TESSA_ID } from '../../../tessa/index.js';

const MINE = { withYou: true }, NEXT = { on: 'start', round: [2, 99], lastRound: false, ...MINE }, YOURS = { actor: 'you', ...MINE };
const DREW = { on: 'drew', actor: 'me', from: 'stock', ...MINE }, LEFT = { on: 'discarded', actor: 'me', ...MINE };
const QUIET = { on: 'turn', actor: 'other', lastRound: false, ...MINE }, CHAT = 62;
const RANKS = Array.from({ length: 13 }, (_, i) => i + 1);
const only = (scene) => ({ max: 2, ...scene, as: TESSA_ID });

export const TESSA_SCENES = [
  { id: 'mateWonLast', family: 'start', weight: 86, when: { ...NEXT, won: 'you' } },
  { id: 'foeWonLast', family: 'start', weight: 80, when: { ...NEXT, won: 'other' } },
  { id: 'half', family: 'start', weight: 90, max: 1, when: { ...NEXT, half: true } },
  { id: 'mateOpen', family: 'yourDown', weight: 120, when: { on: 'laidDown', first: true, ...YOURS } },
  { id: 'mateFast', family: 'yourDown', weight: 122, when: { on: 'laidDown', lap: [1, 2], ...YOURS } },
  { id: 'mateTake', family: 'take', weight: 52, when: { on: 'drew', from: 'discard', joker: false, ...YOURS } },
  { id: 'mateUnload', family: 'add', weight: 74, when: { on: 'laidOff', adds: [2, 99], ...YOURS } },
  { id: 'mateLow', family: 'low', weight: 72, when: { on: 'discarded', left: 2, ...YOURS } },
  { id: 'longRound', family: 'long', weight: 66, max: 1, when: { on: 'turn', open: true, lap: [7, 99], ...MINE } },
  // ── Su mano: siempre es cierto (hand.js) ──
  { id: 'startJoker', family: 'hand', weight: 88, max: 1, when: { on: 'start', jokers: [1, 4], ...MINE } },
  { id: 'startGood', family: 'hand', weight: 84, max: 1, when: { on: 'start', near: [0, 1], ...MINE } },
  { id: 'startBad', family: 'hand', weight: 82, max: 1, when: { on: 'start', near: [4, 99], ...MINE } },
  { id: 'drewLast', family: 'luck', weight: 96, when: { ...DREW, near: 0, gained: [1, 9] } },
  { id: 'drewJoker', family: 'luck', weight: 94, when: { ...DREW, joker: true } },
  { id: 'drewHelps', family: 'luck', weight: 68, when: { ...DREW, joker: false, near: [1, 9], gained: [1, 9] } },
  { id: 'drewNothing', family: 'luck', weight: 60, max: 1, when: { ...DREW, joker: false, near: [1, 99], gained: [-9, 0] } },
  { id: 'near1', family: 'hand', weight: 74, when: { ...LEFT, near: 1 } },
  { id: 'near2', family: 'hand', weight: 66, when: { ...LEFT, near: 2 } },
  { id: 'near3', family: 'hand', weight: 66, max: 1, when: { ...LEFT, near: 3 } },
  { id: 'stillFar', family: 'hand', weight: 62, max: 1, when: { ...LEFT, near: [4, 99] } },
  { id: 'twin', family: 'hand', weight: 64, max: 1, when: { ...LEFT, twin: true, near: [1, 99] } },
  { id: 'faces', family: 'hand', weight: 66, max: 1, when: { ...LEFT, faces: [3, 12], near: [1, 99] } },
  { id: 'holdJoker', family: 'hand', weight: 66, max: 1, when: { ...LEFT, jokers: [1, 4], near: [1, 99] } },
  { id: 'missed', family: 'luck', weight: 100, when: { on: 'discarded', missed: true, ...MINE } },
  { id: 'snatched', family: 'luck', weight: 98, when: { on: 'drew', snatched: true, ...MINE } },
  { id: 'youNear1', family: 'yours', weight: 76, max: .6, when: { on: 'discarded', youNear1: true, ...YOURS } },
  // ── Una carta con nombre: una escena por número, y por pinta ──
  ...RANKS.flatMap((n) => [
    { id: `needRank-${n}`, family: 'hand', weight: 82, max: 1, when: { ...LEFT, near: 1, needRank: n } },
    { id: `pair-${n}`, family: 'hand', weight: 70, max: 1, when: { ...LEFT, near: [1, 99], pair: n } },
    { id: `iDrop-${n}`, family: 'card', weight: 50, max: 1, when: { on: 'discarded', actor: 'me', rank: n, left: [3, 13], ...MINE } },
    { id: `iTake-${n}`, family: 'card', weight: 64, max: 1, when: { on: 'drew', from: 'discard', actor: 'me', rank: n, ...MINE } },
    { id: `iAdd-${n}`, family: 'add', weight: 64, max: 1, when: { on: 'laidOff', actor: 'me', rank: n, ...MINE } },
    { id: `mateDrop-${n}`, family: 'card', weight: 48, max: 1, when: { on: 'discarded', rank: n, left: [3, 13], ...YOURS } },
    { id: `mateTake-${n}`, family: 'card', weight: 62, max: 1, when: { on: 'drew', from: 'discard', rank: n, ...YOURS } },
    { id: `foeTake-${n}`, family: 'card', weight: 64, max: 1, when: { on: 'drew', from: 'discard', actor: 'other', rank: n, ...MINE } },
  ]),
  ...[0, 1, 2, 3].flatMap((n) => [
    { id: `needSuit-${n}`, family: 'hand', weight: 81, max: 1, when: { ...LEFT, near: 1, needSuit: n } },
    { id: `suit-${n}`, family: 'hand', weight: 66, max: 1, when: { ...LEFT, near: [1, 99], lots: n } },
  ]),
  // ── Conversar, si la mesa lleva un rato callada ──
  { id: 'chat', family: 'chat', weight: CHAT, max: 1, when: QUIET },
  { id: 'chatting', family: 'chat', weight: CHAT, max: .3, when: QUIET }, // lo que sólo diría jugando: lo de arriba también lo cuenta mirando (js/tessa/beside-lines.js)
].map(only);
/** Lo que se dice en dos partes, como una adivinanza (dos-1 y dos-1b): la segunda llega un rato después, pase lo que pase. lines: sus frases, por escena. */
export const inTwo = (lines) => Object.keys(lines).filter((id) => /^dos-\d+$/.test(id)).flatMap((id) => [{ id, family: 'dos', weight: CHAT, max: 1, familyMax: .6, when: QUIET }, { id: `${id}b`, family: 'answer', weight: 112, max: 1, always: true, after: id, when: MINE }]).map(only);
