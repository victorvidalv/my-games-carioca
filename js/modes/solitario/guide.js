// Quien da las pistas: busca de a poco, sin detener la pantalla (solver.js), y sólo aconseja jugadas que llevan a ganar. También dice si ya no se puede y hasta dónde habría que volver.
import { listMoves, readMove } from './rules.js';
import { search } from './solver.js';

const HINT = { most: 40000 }, PEEK = { most: 400 }, BACK = { most: 6000 };
const SLICE_MS = 7;

export class Guide {
  #path = null; // las jugadas que quedan de un camino que gana, mientras se siga por él
  #turn = 0; // una búsqueda nueva deja sin efecto a la anterior

  /** pause(): espera a que la pantalla se dibuje. */
  constructor(game, pause = () => new Promise((ok) => { setTimeout(ok); })) { this.game = game; this.pause = pause; }

  /** Se jugó eso. Si era lo aconsejado, el camino sigue sirviendo. */
  moved(move) { this.#turn++; this.#path = this.#path?.[0] === move ? this.#path.slice(1) : null; }
  /** Cambió la mesa de otra forma. */
  forget() { this.#turn++; this.#path = null; }

  /** Lo que encontró, o null si mientras tanto se jugó algo. */
  async #search(state, how) {
    const mine = ++this.#turn, run = search(state, this.game.take, { chunk: 60, ...how });
    for (let from = performance.now(); ;) {
      const { done, value } = run.next();
      if (done) return value;
      if (performance.now() - from < SLICE_MS) continue;
      await this.pause();
      if (mine !== this.#turn) return null;
      from = performance.now();
    }
  }

  /** Qué conviene jugar: { move }, { lost: true } si ya no hay cómo ganar, o null si ya se jugó otra cosa. */
  async hint() {
    if (this.#path?.length) return { move: this.#path[0] };
    const { state } = this.game, found = await this.#search(state, HINT);
    if (!found || found.lost) return found;
    if (found.moves?.length) { this.#path = found.moves; return { move: found.moves[0] }; }
    return { move: useful(state) ?? 'd' }; // ni sí ni no: algo que dé vuelta una carta o suba, y si no, sacar
  }
  /** ¿Es claro que ya no se puede ganar? Mira poco: basta para cuando no queda nada que hacer. */
  async isStuck() {
    if (this.#path) return false;
    const found = await this.#search(this.game.state, PEEK);
    if (found?.moves) this.#path = found.moves;
    return !!found?.lost;
  }
  /** Cuántas jugadas hay que deshacer para que se pueda ganar de nuevo. Si desde un punto se puede, desde los anteriores también: por eso va partiendo por la mitad. null si se jugó algo mientras. */
  async wayBack() {
    const { past } = this.game;
    let from = 0, to = past.length, path = null;
    while (to - from > 1) {
      const middle = (from + to) >> 1, found = await this.#search(past[middle], BACK);
      if (!found) return null;
      if (found.moves) { from = middle; path = found.moves; } else to = middle;
    }
    const steps = past.length - from;
    return { steps, keep: () => { this.#path = path; } };
  }
}

/** Lo primero que salta a la vista: subir a casa, o mover algo que destape. */
function useful(state) {
  return listMoves(state).find((move) => {
    const { from, at, to, count } = readMove(move);
    return to === 'home' || from === 'waste' || (from === 'col' && count === state.cols[at].up.length && state.cols[at].down.length > 0);
  });
}
