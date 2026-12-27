// Los diez estilos: a qué juega cada rival. El nivel (levels.js) dice qué tan bien piensa; el estilo, qué anda buscando.
// Un mismo estilo se juega en los cuatro niveles: donde un rasgo trae cuatro valores son los de Fácil, Normal, Difícil y Experto.
// name es lo que se lee al elegir rival: qué hace, en pocas palabras y con un verbo, para que se entienda sin explicación y sirva a cualquiera. Quién juega a qué va junto a cada personaje (characters.js y skins.js).
//  block      cuánto evita botar lo que le sirve al siguiente (si no se dice, lo de su nivel)
//  caution    cuánto le pesan los puntos que tiene en la mano (menos de 1 = arriesga)
//  heft       cuánto le pesa, por gusto, cada punto de lo que bota: más de 0 suelta lo alto, menos de 0 lo guarda
//  rush       lo mismo, cuando alguien ya se bajó o le queda poco
//  breaks     peligro con el que rompe su juego para soltar puntos (si no se dice, lo de su nivel)
//  quits      en los niveles que no calculan: con tantas cartas por juntar o más, y alguien abajo, deja de armar y suelta lo alto
//  waits      turnos de más (o de menos) que se guarda la jugada mientras nadie se baja
//  waitsFrom  se la guarda también cuando le sobrarían al menos estas cartas
//  hoards     ya bajado, turnos que se guarda lo que calza para soltarlo todo de una vez
//  curious    toma del pozo cartas que combinan aunque no lo acerquen todavía
//  picks      toma del pozo si le ahorra al menos esos turnos (si no se dice, lo de su nivel)
//  shy        sólo toma del pozo si con eso queda a lo más a tantas cartas de bajarse
//  masks      cada ronda se pone otro de estos estilos
//  focus, eyes   sus descuidos y lo que no ve, respecto de su nivel: compensan lo que cuesta cada estilo, para que ninguno sea mejor rival
// Después de cambiar algo, `npm run torneo` muestra si se notan y si siguen parejos.
import { isFull } from '../engine/rules.js';
import { LEVELS } from './levels.js';

const PLAIN = { block: null, caution: 1, heft: 0, rush: null, breaks: null, quits: Infinity, waits: 0, waitsFrom: Infinity, hoards: 0, curious: 0, picks: null, shy: Infinity, masks: false, focus: 1, eyes: 1 };
export const STYLES = {
  // Anota lo que recoge el siguiente y no se lo da; prefiere botarle lo mismo que él ya botó.
  bloquea: { name: 'Te corta el paso', block: [1.5, 1.5, 2, 1], focus: [.9, 1, 1, 1] },
  // Junta figuras y ases y bota las bajas: cierra más que nadie, y si lo pillan paga caro.
  arriesga: { name: 'Se arriesga', heft: [-.6, -.6, -.7, -.9], caution: [.35, .35, .35, .5], breaks: Infinity, focus: [.5, .2, .2, 1] },
  // Tiene la jugada lista y no la muestra hasta que otro abre.
  espera: { name: 'Se baja al final', waits: [4, 5, 5, 4], waitsFrom: 1 },
  // Va por la primera bajada, sin mirar a quién ayuda ni cuánto le queda en la mano.
  corre: { name: 'Se baja rápido', waits: -9, block: 0, caution: .6, curious: .5, picks: [null, .8, .6, .8], eyes: [.7, .5, .5, 1] },
  // Se tienta con el pozo: toma cartas que combinan, aunque se le note lo que junta.
  curiosea: { name: 'Toma del pozo', curious: [2, 1.5, 2.5, 1], picks: [null, null, .2, .6], focus: [1.15, .9, .4, 1], eyes: [.6, .5, 1, 1] },
  // Arma con calma mientras nadie se baja; apenas alguien se baja saca cuentas y suelta lo que pesa, aunque rompa su juego.
  calcula: { name: 'Saca cuentas', heft: [0, 0, -.5, -.5], rush: 3, breaks: [null, null, .05, .05], quits: [4, 3, null, null] },
  // Desde la primera carta suelta figuras y ases: nunca lo pillan con mucho.
  aligera: { name: 'Suelta lo alto', heft: [1, 1.5, 2, 2], focus: [1.1, 1.2, 1, 1] },
  // Casi no toca el pozo: nadie sabe qué junta hasta que se baja.
  disimula: { name: 'Esconde su juego', shy: [0, 1, 1, 2], focus: [.7, .2, .1, 1] },
  // Ya bajado, se guarda lo que calza y lo suelta todo junto para cerrar de golpe.
  remata: { name: 'Cierra de golpe', hoards: [5, 5, 6, 5], focus: [.85, 1, 1, 1] },
  // Cada ronda juega distinto.
  improvisa: { name: 'Improvisa', masks: true },
};

const LEVEL_IDS = Object.keys(LEVELS);
/** Los rasgos de un estilo en un nivel. Sin estilo, los de un rival cualquiera. */
export function getStyle(id, level = 'normal') {
  const style = { ...PLAIN }, at = LEVEL_IDS.indexOf(level);
  for (const [trait, value] of Object.entries(STYLES[id] ?? {})) style[trait] = (Array.isArray(value) ? value[at] : value) ?? PLAIN[trait];
  return style;
}

// Hay estilos que sólo se ven si sobran cartas después de bajarse, y otros que no se lucen en esas rondas.
const ANYTIME = ['arriesga', 'aligera', 'disimula'], TO_SPARE = ['espera', 'remata'], TIGHT = ['bloquea', 'corre', 'curiosea'];
/** Qué se pone esta ronda quien improvisa: nunca lo de la anterior y, si su nivel calcula, algo que sirva para lo que se pide. */
export function pickMask({ needs }, skill, rng, last) {
  const fitting = isFull(needs[0]) || needs.length > 2 ? TIGHT : TO_SPARE;
  const pool = [...ANYTIME, ...(skill.outs ? fitting : [...TO_SPARE, ...TIGHT])].filter((id) => id !== last);
  return pool[Math.floor(rng() * pool.length)];
}
