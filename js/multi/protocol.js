// Lo que el juego y el servidor de salas se dicen. Lo usan los dos lados, así que aquí no hay pantalla ni red.
//
// Del juego al servidor, siempre { t, … }:
//   hello { v, id, code, who, fresh? }   lo primero, y pide entrar: la versión de este protocolo, el secreto de este equipo, el código de la sala y { name, avatar }
//                               de «Tu jugador». fresh: si hay una partida en pausa de otras personas, la borra
//   leave {}                    deja la sala
//   setup { scoring?, level?, rival? }   sólo quien abrió la sala, antes de empezar
//   start {} · act { n, action } · ready {} (ronda siguiente) · again {} (de vuelta a la sala)
//   here {} · away {}           la persona está mirando el juego, o lo dejó en segundo plano
//   ping {}                     ¿sigue ahí el servidor? Contesta pong
// Del servidor al juego:
//   welcome {}                  entró
//   room { room }               la sala como la ve ese puesto (roomView), o null si ya no está en ninguna
//   play { game, seq, events, state, n? }   la partida como la ve ese puesto (engine/seat.js) y lo que acaba de pasar; sin events, sólo cómo está. n: la jugada suya que contesta
//   say { seat, text, ms, acts }        un rival comenta
//   no { text, why? }           algo no se pudo: 'join' (entrar; paused: con fresh sí se podría) o 'act' (una jugada, y viene seguida de cómo está todo)
//   bye { why }                 el servidor corta: 'code' (no es ése), 'tries' (demasiados intentos), 'closed' (el servidor no tiene código), 'old' (hay que actualizar el juego), 'stale' (hay que actualizar el servidor) o 'moved' (entró desde otro equipo)
import { SCORING } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { AVATARS } from '../app/characters.js';

export const VERSION = 1;
export const SEATS = 3; // puestos de la mesa
export const PEOPLE = 2; // personas que hacen falta para empezar
/** Los puntajes con que se juega: los mismos de la Clásica y la Copa. */
export const SCORINGS = ['clasica', 'torneo'];
export const NAME_MAX = 14;
/** El código de la sala. Hay uno solo, y lo conoce el servidor (variable ROOM_CODE). */
export const CODE_LENGTH = 6;
export const isCode = (x) => typeof x === 'string' && new RegExp(`^\\d{${CODE_LENGTH}}$`).test(x);
/** El secreto con que un equipo recupera su puesto: 128 bits al azar que inventa él y que nadie más ve. */
export const newId = () => crypto.randomUUID();
export const isId = (x) => typeof x === 'string' && /^[\da-f-]{36}$/.test(x);

/** Lo que alguien escribió como nombre, en una línea, corto y sin caracteres que desarmen el texto de los demás. '' si no puso ninguno. */
export function cleanName(name) {
  if (typeof name !== 'string') return '';
  const text = [...name.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}\u115f\u1160\u3164]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
  return text.toLowerCase() === 'tú' ? '' : text; // el nombre de quien no ha puesto uno
}
export const cleanWho = (who) => ({ name: cleanName(who?.name), avatar: AVATARS.some((a) => a.id === who?.avatar) ? who.avatar : AVATARS[0].id });

/** Nombres para mostrar: quien no puso uno es «Jugador 2», y si dos se llaman igual, el segundo lleva un número. */
export function distinct(names) {
  const taken = new Set();
  return names.map((name, i) => {
    const base = name || `Jugador ${i + 1}`;
    let out = base;
    for (let k = 2; taken.has(out.toLowerCase()); k++) out = `${base} ${k}`;
    taken.add(out.toLowerCase());
    return out;
  });
}

/** Lo que se elige en la sala; lo que venga mal queda como estaba. rivals: a quiénes se puede invitar. */
export function cleanSetup(now, patch, rivals) {
  const pick = (key, ok) => (ok(patch?.[key]) ? patch[key] : now[key]);
  return {
    scoring: pick('scoring', (x) => SCORINGS.includes(x) && Object.hasOwn(SCORING, x)),
    level: pick('level', (x) => typeof x === 'string' && Object.hasOwn(LEVELS, x)),
    rival: pick('rival', (x) => rivals.includes(x)),
  };
}

const id = Number.isInteger;
const SHAPES = {
  drawStock: () => ({}), drawDiscard: () => ({}),
  layDown: ({ groups: g }) => Array.isArray(g) && g.length <= 4 && g.every((x) => Array.isArray(x) && x.length <= 13 && x.every(id)) && { groups: g },
  layOff: ({ card, meld, side }) => id(card) && id(meld) && { card, meld, side: side === 'start' ? 'start' : 'end' },
  discard: ({ card }) => id(card) && { card },
};
/** La jugada, sólo con lo que lleva una de su tipo; null si no tiene forma de jugada. Si vale o no, lo dice el motor. */
export function cleanAction(a) {
  const rest = typeof a?.type === 'string' && Object.hasOwn(SHAPES, a.type) && SHAPES[a.type](a);
  return rest ? { type: a.type, ...rest } : null;
}
