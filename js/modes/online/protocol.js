// Lo que el juego y el servidor de salas se dicen. Lo usan los dos lados, así que aquí no hay pantalla ni red.
//
// Del juego al servidor, siempre { t, … }:
//   hello { v, id, code, who, can?, fresh? }   lo primero, y pide entrar: la versión de este protocolo, el secreto de este equipo, el código de la sala y { name, avatar }
//                               de «Tu jugador». can: lo que este juego sabe hacer y otro más antiguo no ('teams', desde la 1.65; 'ask', desde la 1.71: contestarle a su compañera; 'later': conoce a los personajes que llegaron después (LATER, en cast.js)). fresh: si hay una partida en pausa de otras personas, la borra
//   leave {}                    deja la sala
//   setup { scoring?, level?, table?, rival?, second?, teams?, mate? }   mate: con quién juega, un puesto como los ve en room.seats o 'cpu'. Sólo quien abrió la sala, antes de empezar
//   start {} · act { n, action } · ready {} (ronda siguiente) · again {} (de vuelta a la sala)
//   sort { order, slots }       por equipos: cómo tiene ordenada su mano (ids de carta: el atril, y lo que está armando por cada combinación), para que su compañero la vea igual
//   answer { n, yes }           lo que contesta a ask
//   here {} · away {}           la persona está mirando el juego, o lo dejó en segundo plano
//   ping {}                     ¿sigue ahí el servidor? Contesta pong
// Del servidor al juego:
//   welcome {}                  entró
//   room { room }               la sala como la ve ese puesto (roomView), o null si ya no está en ninguna. Un servidor anterior a la 1.64 no manda table ni second: la mesa es de 3;
//                               uno anterior a la 1.65 no manda teams: no hay equipos. Con equipos y sin empezar trae line: la mesa en orden de turno (teams.js), partiendo por quien mira
//   play { game, seq, events, state, n?, teams?, mate?, piloted? }   la partida como la ve ese puesto (engine/seat.js) y lo que acaba de pasar; sin events, sólo cómo está. n: la jugada suya que contesta. teams: es por equipos.
//                               piloted: terminó, y al final jugaba el piloto por esa persona: no le suma estrellas (un servidor que todavía no lo sabe no lo dice).
//                               mate: en el turno de esa persona, las cartas de su compañero: { hand, slots? }, en el orden en que las tiene y con los ids de lo que está armando; slots es null si no se sabe, y una CPU, que no ordena, no lo trae.
//                               En state siguen tapadas, como las de cualquiera. Un servidor anterior a la 1.66 no las manda
//   mate { mate }               su compañero las movió, en el turno de esa persona
//   ask { n, ms, groups, left } por equipos: su compañera es una CPU, se puede bajar con esas cartas (una lista por combinación), le quedarían left después de botar, y le pregunta si lo hace.
//                               Espera ms; después, o con la jugada siguiente, ya decidió. Sólo le llega a él. Con un no, bota otra cosa y vuelve a preguntar en su turno siguiente
//   say { seat, text, ms, acts }        un rival comenta
//   no { text, why? }           algo no se pudo: 'join' (entrar; paused: con fresh sí se podría) o 'act' (una jugada, y viene seguida de cómo está todo)
//   bye { why }                 el servidor corta: 'code' (no es ése), 'tries' (demasiados intentos), 'closed' (el servidor no tiene código), 'old' (hay que actualizar el juego), 'stale' (hay que actualizar el servidor) o 'moved' (entró desde otro equipo)
import { CLASSIC, INDIVIDUAL, MODERN, PAIRS } from '../../engine/names.js';
import { SCORING, tallyOf } from '../../engine/scoring.js';
import { LEVELS } from '../../ai/levels.js';
import { AVATARS } from '../../people/characters.js';

export const VERSION = 1;
export const TABLES = [3, 4]; // de cuántos puestos puede ser la mesa: los que no ocupa una persona los juega una CPU
export const PEOPLE = { least: 2, most: 3 }; // personas que hacen falta para empezar, y las que caben en cualquier mesa
/** Los formatos con que se juega. Aquí viajan con estos nombres, de antes de que se pudieran elegir en todos los modos: Clásica y Moderna (scoring.js, TALLIES). */
const SENT = { [CLASSIC]: INDIVIDUAL, [MODERN]: PAIRS };
const SCORINGS = Object.values(SENT);
export const tallyIn = ({ scoring }) => tallyOf({ scoring });
export const scoringWith = (tally) => SENT[tally];
const NAME_MAX = 14;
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

/**
 * Lo que se elige en la sala; lo que venga mal queda como estaba, y lo que falte (una sala guardada antes de la 1.64) se completa.
 * rival es la primera CPU y second la que se suma si quedan dos puestos libres: nunca la misma. rivals: a quiénes se puede invitar.
 */
export function cleanSetup(now, patch, rivals) {
  const pick = (key, ok, usual) => [patch?.[key], now?.[key]].find(ok) ?? usual;
  const setup = {
    scoring: pick('scoring', (x) => SCORINGS.includes(x) && Object.hasOwn(SCORING, x), SCORINGS[0]),
    level: pick('level', (x) => typeof x === 'string' && Object.hasOwn(LEVELS, x), 'normal'),
    table: pick('table', (x) => TABLES.includes(x), TABLES[0]),
    rival: pick('rival', (x) => rivals.includes(x), rivals[0]),
    second: pick('second', (x) => rivals.includes(x)),
    teams: pick('teams', (x) => typeof x === 'boolean', false), // se recuerda aunque la mesa sea de 3
  };
  // Si se pide al que ya estaba en el otro puesto, se cambian.
  if (setup.rival === setup.second) { if (setup.rival !== now?.rival) setup.second = now?.rival; else setup.rival = now?.second ?? setup.rival; }
  if (!setup.second || setup.rival === setup.second) setup.second = rivals.find((x) => x !== setup.rival);
  return setup;
}
/** Quiénes hacen de CPU con esa cantidad de personas, en el orden de la mesa. */
export const cpusFor = ({ table = TABLES[0], rival, second }, people) => [rival, second].slice(0, Math.max(0, table - people));

const id = Number.isInteger;
const SHAPES = {
  drawStock: () => ({}), drawDiscard: () => ({}),
  layDown: ({ groups: g }) => Array.isArray(g) && g.length <= 4 && g.every((x) => Array.isArray(x) && x.length <= 13 && x.every(id)) && { groups: g },
  layOff: ({ card, meld, side }) => id(card) && id(meld) && { card, meld, side: side === 'start' ? 'start' : 'end' },
  discard: ({ card }) => id(card) && { card },
};
const ids = (x) => Array.isArray(x) && x.length <= 40 && x.every(id);
/** El orden de una mano, o null si no lo es. */
export const cleanSort = ({ order, slots }) => (ids(order) && Array.isArray(slots) && slots.length <= 4 && slots.every(ids) ? { order, slots } : null);
/** La jugada, sólo con lo que lleva una de su tipo; null si no tiene forma de jugada. Si vale o no, lo dice el motor. */
export function cleanAction(a) {
  const rest = typeof a?.type === 'string' && Object.hasOwn(SHAPES, a.type) && SHAPES[a.type](a);
  return rest ? { type: a.type, ...rest } : null;
}
