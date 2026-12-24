// Lo que dicen los rivales, en dos pasos:
//   occasions(): mira qué pasó en la mesa y dice qué caso es, quién puede hablar y de quién.
//   Chatter:     decide si toca hablar y elige una frase de ese caso sin repetirse.
// Sólo usan lo que todos ven. {tu} es el nombre de la persona (si no puso nombre, esas frases
// no salen) y {quien} el del otro rival aludido. Las frases no deben suponer género.
export const MAX_LENGTH = 36;

// chance: probabilidad de hablar · gap: ms de silencio desde la última frase · once: grupo que sale una vez por ronda
const talk = (chance, gap = 0, once = null) => ({ chance, gap, once });
export const CASES = {
  startFirst: { ...talk(.9), lines: ['Suerte a todos', 'Hola, {tu}. ¿Jugamos?', 'Partimos con calma', 'Buenas cartas para todos', 'Suerte, {tu}', 'A ver qué me tocó…'] },
  startNext: { ...talk(.6), lines: ['Vamos con otra', 'Ronda nueva, suerte nueva', 'A ver qué me tocó…', 'Esta ronda es mía', 'Aquí vamos de nuevo', 'Barajen bien, ¿ya?'] },
  startLast: { ...talk(1), lines: ['Última ronda, todo o nada', 'Aquí se define todo', 'La última, {tu}', 'Llegó la hora de la verdad'] },
  youWonRound: { ...talk(.8), lines: ['La anterior fue tuya, {tu}', 'Buen cierre el tuyo', 'Ahora quiero la revancha', 'No te confíes, ¿eh?'] },
  youLead: { ...talk(.8), lines: ['Vas ganando… por ahora', '{tu} va arriba, ojo', 'Hay que frenar a {tu}', 'Disfruta la ventaja'] },
  meLead: { ...talk(.8), lines: ['Voy ganando, qué lindo', 'Síganme si pueden', 'Hoy ando con suerte', '¿Me alcanzas, {tu}?'] },
  theyLead: { ...talk(.8), lines: ['Hay que frenar a {quien}', '{quien} va ganando, ojo', '¿Nadie detiene a {quien}?'] },

  think: { ...talk(.1, 20000), lines: ['Mmm…', 'A ver, a ver…', 'Déjenme pensar…', '¿Mazo o pozo?', 'Veamos…', 'Hay que pensarlo bien', 'Un segundo…', 'Con calma…', 'Qué hago, qué hago…'] },
  // Puro teatro: sale al azar, sin mirar la carta.
  meDraw: { ...talk(.11, 16000), lines: ['Uy, qué mala carta', 'Mmm, no era esa', 'Nada por aquí…', 'El mazo no me quiere', 'Peor es nada', 'Interesante…', 'Vaya, vaya…', 'Esto se va armando', '¿Y esta para qué?', 'Ay, mazo, mazo…'] },
  meTake: { ...talk(.35, 9000), lines: ['Esa me sirve', 'Me la llevo', 'Esta no la dejo pasar', 'Con permiso…', 'Buen pozo'] },
  meTakeYours: { ...talk(.45, 8000), lines: ['Gracias por esa', 'Gracias, {tu}', 'Qué amable, {tu}', '¿No la querías? Yo sí', 'Bota otra así', 'Me la llevo, gracias'] },
  meTakeTheirs: { ...talk(.4, 9000), lines: ['Gracias, {quien}', 'Esa me sirve, {quien}', 'Buen regalo, {quien}', 'Lo que {quien} bota, yo tomo'] },
  meTakeJoker: { ...talk(1), lines: ['¡Un joker! Mío', '¿Quién bota un joker?', '¡Qué regalo!'] },
  youTake: { ...talk(.45, 8000), lines: ['Mmm, buena elección', 'Interesante…', 'Tomo nota', '¿Para qué será?', 'Te vi, {tu}', '¿Qué estás armando, {tu}?', 'Ojo con lo que toma {tu}'] },
  youTakeMine: { ...talk(.55, 8000), lines: ['No debí botar esa', 'Así que esa querías…', 'De nada, {tu}', 'Uy, te ayudé', 'Buena elección, era mía', 'La próxima no te la doy'] },
  youTakeJoker: { ...talk(1), lines: ['¡Se llevó el joker!', 'Qué suerte, {tu}', 'Ese joker lo quería yo'] },
  youDropJoker: { ...talk(1), lines: ['¿¡Botaste un joker!?', '¿Seguro, {tu}? Es un joker', 'Un joker en el pozo, vaya'] },

  meDown: { ...talk(1), lines: ['¡Me bajo!', 'Ahí van mis cartas', '¡Listo, abajo!', 'Permiso, me bajo', 'Cartas a la mesa', 'Yo también me bajo'] },
  meDownFirst: { ...talk(1), lines: ['¡Abro la mesa!', 'Alguien tenía que empezar', 'Me bajo antes que nadie', 'La primera bajada es mía', 'Te gané la bajada, {tu}'] },
  meDownLast: { ...talk(1), lines: ['¡Por fin me bajo!', 'Más vale tarde que nunca', 'Ya, ahora sí', 'Costó, pero me bajé'] },
  youDown: { ...talk(1), lines: ['Uy, te bajaste', '¡Buena bajada!', 'Bien jugado, {tu}', 'Vas en serio, ¿eh?', 'Se puso buena la cosa', 'Bien ahí, {tu}'] },
  youDownFirst: { ...talk(1), lines: ['Uy, {tu} abrió la mesa', 'Te bajaste antes que nadie', 'Eso no lo esperaba', '¿Ya te bajaste?', 'Hay que apurarse…', 'Bien jugado, {tu}'] },
  theyDown: { ...talk(1), lines: ['Buena bajada, {quien}', 'Uy, {quien} se bajó', 'Bien ahí, {quien}', 'Ojo con {quien}'] },
  youLate: { ...talk(.8, 6000, 'late'), lines: ['Solo faltas tú, {tu}', '¿Y tú, para cuándo?', 'Todos abajo menos tú', '¿Te dejamos arriba, {tu}?'] },

  meAdd: { ...talk(.35, 10000), lines: ['Esta va aquí', 'Una menos', 'Calza perfecto', 'Aquí queda bien', 'Y sigo agregando'] },
  meAddYours: { ...talk(.45, 9000), lines: ['Te dejo esta, {tu}', 'Gracias por el espacio', 'Tu juego me sirve, {tu}', 'Permiso, uso tu juego'] },
  youAdd: { ...talk(.35, 10000), lines: ['Bien pensado', 'Una menos para ti', 'Buen ojo, {tu}', 'Ahí calzaba justo'] },
  youAddMine: { ...talk(.5, 8000), lines: ['¿En mi juego? Ya, bueno', 'Oye, ese juego es mío', 'De nada por el espacio', 'Usa nomás, {tu}'] },

  meLow1: { ...talk(.9, 3000, 'meLow'), lines: ['¡Me queda una!', 'Una carta y cierro', 'Última carta, atención'] },
  meLow2: { ...talk(.6, 5000, 'meLow'), lines: ['Me quedan dos…', 'Dos cartas y listo', 'Ya casi cierro…'] },
  youLow1: { ...talk(.9, 3000, 'youLow'), lines: ['¡Te queda una!', 'Ojo, a {tu} le queda una', '{tu} está por cerrar', 'Esto se pone tenso'] },
  youLow2: { ...talk(.6, 5000, 'youLow'), lines: ['Te quedan dos…', 'Ojo, que {tu} ya cierra', 'Te queda poquito'] },
  theyLow: { ...talk(.6, 5000, 'theyLow'), lines: ['Ojo, {quien} casi cierra', 'A {quien} le queda poco', 'Cuidado con {quien}'] },
  reshuffle: { ...talk(.8, 3000), lines: ['Se acabó el mazo', 'A barajar de nuevo', 'Qué ronda más larga'] },
  slow: { ...talk(1, 0, 'slow'), lines: ['Sin apuro, {tu}', 'Piénsalo con calma', 'Aquí te esperamos', '¿Sigues ahí?', 'Te toca, {tu}'] },
};

// Un toque propio de cada personaje
export const OWN = {
  vincent: { think: ['Aquí hay gato encerrado…', 'Un caso difícil…'], meDown: ['Caso cerrado', 'Todas las pistas encajan'], youDown: ['No vi esa pista', 'Muy sospechoso, {tu}'], youTake: ['Anotado en mi libreta'], meDraw: ['Esta carta sabe algo…'], startNext: ['Se abre otro caso'] },
  scarlett: { think: ['Todo a su tiempo…'], meDown: ['Con elegancia', 'Así se hace'], youDown: ['Vaya, qué estilo', 'Me sorprendes, {tu}'], youTake: ['Qué buen gusto'], meDraw: ['Esta no combina conmigo'], meTakeYours: ['Qué detalle, {tu}'] },
  winston: { think: ['Veamos las opciones…', 'La paciencia es clave'], meDown: ['La experiencia paga', 'Como en los viejos tiempos'], youDown: ['Una jugada notable', 'Excelente, {tu}, lo admito'], youTake: ['Sabia elección'], meDraw: ['He visto cartas peores'] },
  ruby: { think: ['Qué nervios…'], meDown: ['¡Toma ya!', '¡A bailar, cartas!'], youDown: ['¡No puede ser!', '¡Oye, {tu}, espérame!'], youTakeMine: ['¡Oye, esa era linda!'], meDraw: ['¡Ay, no, esta no!'], meTakeYours: ['¡Te adoro, {tu}!'] },
  charlie: { think: ['Ay, no sé…', '¿Qué estaba haciendo?'], meDown: ['¡Me resultó!', '¡Miren, me bajé!'], youDown: ['¿Cómo lo hiciste?', '¡Enséñame, {tu}!'], youTakeMine: ['Uy, la boté mal'], meDraw: ['¿Esta es buena o mala?'] },
  vivian: { think: ['Silencio, pienso…'], meDown: ['Según lo planeado', 'Era cosa de tiempo'], youDown: ['Lo veía venir', 'Admito que fue buena'], youTake: ['Lo tendré en cuenta'], meDraw: ['Tal como esperaba'] },
};

/**
 * Casos que calzan con lo que acaba de pasar: [{ id, seat (quien habla), about (aludido) }].
 * e: { type: 'start' | 'turn' | 'slow' | 'drew' | 'laidDown' | 'laidOff' | 'discarded', player, from, card, giver, owner, reshuffled }
 * s es el estado después de la jugada. La persona es el jugador 0.
 */
export function occasions(s, e, rng = Math.random) {
  const rivals = s.players.map((_, i) => i).slice(1);
  const any = (list) => list[Math.floor(rng() * list.length)];
  const others = rivals.filter((i) => i !== e.player);
  const say = (id, seat, about = null) => [{ id, seat, about }];
  const down = (i) => s.downTurn[i] !== null;
  // En la escala real el joker no sirve: botarlo ahí es lo lógico.
  const round = s.rounds[s.roundIndex];
  const jokerMatters = e.card?.joker && (round !== 'real' || s.rules.fullJokers.real > 0);

  if (e.type === 'start') {
    if (s.roundIndex === 0) return say('startFirst', any(rivals));
    if (s.roundIndex === s.rounds.length - 1) return say('startLast', any(rivals));
    const plain = say('startNext', any(rivals));
    if (rng() < .4) return plain;
    const total = s.players.map((_, i) => s.scores.reduce((t, r) => t + r[i], 0));
    const best = Math.min(...total), leader = total.indexOf(best);
    if (s.scores.at(-1)[0] === 0 && rng() < .5) return say('youWonRound', any(rivals));
    if (total.filter((t) => t === best).length > 1) return plain;
    if (leader === 0) return say('youLead', any(rivals));
    const rest = rivals.filter((i) => i !== leader);
    return rest.length && rng() < .5 ? say('theyLead', any(rest), leader) : say('meLead', leader);
  }
  if (e.type === 'slow') return say('slow', any(rivals));
  if (e.type === 'turn') {
    if (e.player) return say('think', e.player);
    return !down(0) && rivals.every(down) ? say('youLate', any(rivals)) : [];
  }
  if (e.type === 'drew') {
    if (e.from === 'stock') return e.player ? say('meDraw', e.player) : [];
    const general = rng() < .35; // a veces un comentario suelto en vez de aludir a quien botó la carta
    if (e.player) return jokerMatters ? say('meTakeJoker', e.player)
      : general ? say('meTake', e.player)
      : e.giver === 0 ? say('meTakeYours', e.player)
      : e.giver > 0 ? say('meTakeTheirs', e.player, e.giver) : say('meTake', e.player);
    return jokerMatters ? say('youTakeJoker', any(rivals)) : e.giver > 0 && !general ? say('youTakeMine', e.giver) : say('youTake', any(rivals));
  }
  if (e.type === 'laidDown') {
    const rest = s.players.map((_, i) => i).filter((i) => i !== e.player);
    const first = !rest.some(down), last = rest.every(down);
    if (!e.player) return say(first ? 'youDownFirst' : 'youDown', any(rivals));
    if (others.length && rng() < .35) return say('theyDown', any(others), e.player);
    return say(first ? 'meDownFirst' : last ? 'meDownLast' : 'meDown', e.player);
  }
  if (e.type === 'laidOff') {
    if (!e.player) return e.owner > 0 ? say('youAddMine', e.owner) : say('youAdd', any(rivals));
    return say(e.owner === 0 ? 'meAddYours' : 'meAdd', e.player);
  }
  if (e.type === 'discarded') {
    if (e.reshuffled) return say('reshuffle', any(rivals));
    if (!e.player && jokerMatters) return say('youDropJoker', any(rivals));
    const n = s.hands[e.player].length;
    if (n > 2) return [];
    if (!e.player) return say(`youLow${n}`, any(rivals));
    return others.length && rng() < .4 ? say('theyLow', any(others), e.player) : say(`meLow${n}`, e.player);
  }
  return [];
}

export class Chatter {
  constructor({ rng = Math.random, now = () => performance.now() } = {}) {
    Object.assign(this, { rng, now, last: -Infinity, bags: {}, recent: [], said: new Set() });
  }

  newRound() { this.said.clear(); }

  /** Qué se dice tras una jugada: { seat, text, id, line } o null si toca callar. */
  react(state, event) {
    for (const { id, seat, about } of occasions(state, event, this.rng)) {
      const { chance, gap, once, lines } = CASES[id];
      const group = once && `${once}:${once === 'meLow' ? seat : about ?? ''}`;
      if ((group && this.said.has(group)) || this.now() - this.last < gap || this.rng() >= chance) continue;
      const you = state.players[0].name.trim(), named = you && you.toLowerCase() !== 'tú';
      const own = OWN[state.players[seat].character]?.[id];
      const line = (own && this.rng() < .4 && this.#draw(`${seat}.${id}`, own, named)) || this.#draw(id, lines, named);
      if (!line) continue;
      if (group) this.said.add(group);
      this.last = this.now();
      this.recent = [line, ...this.recent].slice(0, 10);
      const text = line.replace('{tu}', you).replace('{quien}', state.players[about]?.name);
      return { seat, id, line, about, text: text[0].toUpperCase() + text.slice(1) };
    }
    return null;
  }

  /** Como un mazo: cada frase sale una vez antes de que se repita alguna, y nunca una recién dicha. */
  #draw(key, list, named) {
    const usable = (t) => !this.recent.includes(t) && (named || !t.includes('{tu}'));
    if (!this.bags[key]?.some(usable)) {
      this.bags[key] = list.map((t) => [this.rng(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    }
    const i = this.bags[key].findIndex(usable);
    return i < 0 ? null : this.bags[key].splice(i, 1)[0];
  }
}
