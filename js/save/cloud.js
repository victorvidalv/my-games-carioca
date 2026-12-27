// El avance en línea: cada tanto, este equipo y el servicio (server/) quedan con lo mismo, sin que nadie haga nada. No conoce la pantalla.
// Se juega siempre con lo guardado aquí: sin conexión, o si el servicio no contesta, no pasa nada y se intenta más tarde.
// Apenas hay algo jugado el equipo inventa un código para su avance (save-code.js). Con ese código se sigue en otro equipo, o en éste si se borró el juego.
import { RELEASE } from '../app/release.js';
import { isChanged, mergeProgress, sumsOf } from './merge.js';
import { pending, sent } from './journal.js';
import { cleanProgress, describeProgress, hasPlayed, pack, unpack } from './progress.js';
import { readPlays } from '../rewards/plays.js';
import { newCode, readCode } from './save-code.js';
import { loadCode, loadDevice, loadJournal, loadLink, loadPlays, readAll, replaceAll, saveCode, saveJournal, saveLink } from './storage.js';

const PATIENCE = 12000; // ms que se espera al servicio
const EVERY = 2 * 60 * 1000;
const TRIES = 3;
const REST = 60 * 60 * 1000, BATCHES = 10; // el diario: cuánto se espera si no lo quieren recibir, y cuántos envíos se hacen de una vez

class Refused extends Error { constructor(status) { super(`El servicio contestó ${status}`); this.status = status; } }

const TROUBLE = { nuevo: 'Actualiza el juego para seguir guardando en línea', ajeno: 'El servicio contestó algo que no se entiende', malo: 'Lo que hay en línea no se pudo abrir en este equipo', red: 'Se guarda en línea al volver la conexión' };
const troubleOf = ({ status }) => (status >= 400 && status < 429 ? 'ajeno' : 'red');
const WAIT = 'Demasiados intentos. Espera unos minutos.', FAR = 'No se pudo llegar al servicio. Revisa tu conexión y prueba de nuevo.';

export class Cloud {
  trouble = null;
  busy = null;
  #rest = 0; // hasta cuándo no se ofrece el diario

  /** server: dónde está el servicio. canChange(): ¿se puede cambiar el avance ahora? Sólo en el inicio, sin nada abierto. onChange(): el avance es otro, hay que volver a cargar. */
  constructor({ server, canChange, onChange }) { Object.assign(this, { server, canChange, onChange }); }

  async #ask(key, path, { method = 'GET', body } = {}) {
    const r = await fetch(`${this.server}/v1/${path}`, {
      method, headers: { Authorization: `Bearer ${key}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body),
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(PATIENCE),
    });
    if (!r.ok && r.status !== 409) throw new Refused(r.status);
    return { taken: r.status === 409, ...await r.json() };
  }

  /** { key, at, trouble, plays }; { off } si aquí se prefirió no guardar en línea; null si todavía no hay nada que guardar. */
  status() {
    const link = loadLink();
    if (!link || link.off) return link && { off: true };
    return { key: link.key, at: link.at, trouble: this.trouble && TROUBLE[this.trouble], plays: readPlays(loadPlays()) };
  }

  /** De quién es un código: { key, name, stars } o { error }. No cambia nada todavía. */
  async check(text) {
    const key = readCode(text), link = loadLink();
    if (!key) return { error: 'Al código le faltan o le sobran letras. Son ocho, como K7M2-P9XD.' };
    if (link?.key === key && !link.off) return { error: 'Ese es el código de este equipo.' };
    try {
      const { about } = await this.#ask(key, 'avance');
      return { key, name: about?.name ?? '', stars: about?.stars ?? 0 };
    } catch ({ status }) {
      return { error: status === 401 ? 'Ese código no existe. Revísalo en el otro equipo.' : status === 429 ? WAIT : FAR };
    }
  }

  /** Sigue con otro código. Lo de aquí y lo de allá se juntan, y el de antes queda en desuso. */
  async use(key) {
    const before = loadLink();
    this.trouble = null;
    saveLink({ key, rev: 0, sums: null, at: null, left: before?.at && before.key !== key ? before.key : before?.left });
    await this.busy; // la de antes, si la había
    await this.sync(true);
  }
  /** No guardar más en línea desde este equipo, o volver a hacerlo. Lo de aquí y lo de allá quedan como están. */
  async turn(on) {
    this.trouble = null;
    const { off, ...link } = loadLink() ?? {};
    saveLink(on ? (link.key ? link : null) : { ...link, off: true });
    if (on) await this.sync(true);
  }

  /** Iguala los dos lados. Uno a la vez. asked: lo acaba de pedir la persona. */
  sync(asked = false) { return this.busy ??= this.#sync(asked).catch((error) => { this.trouble = troubleOf(error); }).finally(() => { this.busy = null; }); }

  async #sync(asked) {
    let link = loadLink();
    if (link?.off) return;
    if (!link) {
      if (!hasPlayed(readAll())) return;
      saveLink(link = { key: newCode(), rev: 0, sums: null, at: null, fresh: true });
    }
    if (globalThis.navigator?.onLine === false) return;
    const { key } = link, same = () => { const now = loadLink(); return now?.key === key && !now.off; }; // mientras se esperaba pudieron cambiarlo
    let there = link.fresh ? { rev: 0 } : await this.#ask(key, `avance?rev=${link.rev}`).catch((error) => {
      if (error.status !== 401) throw error;
      Object.assign(link, { rev: 0, sums: null }); // allá ya no está: se sube de nuevo, con el mismo código
      return { rev: 0 };
    });
    for (let i = 0; i < TRIES && same(); i++) {
      let { rev, sums } = link;
      if (there.rev !== rev && there.box) {
        const got = unpack(there.box, RELEASE);
        if (got.trouble) { this.trouble = got.trouble; return; }
        const bad = `${there.rev} en ${RELEASE}`;
        if (link.bad === bad) { this.trouble = 'malo'; return; } // ya se probó: se espera a que cambie, o a otra versión del juego
        const mine = cleanProgress(readAll()), both = mergeProgress(mine, got.data, sums);
        sums = sumsOf(got.data);
        if (isChanged(both, sumsOf(mine))) {
          if (!asked && !this.canChange()) return; // se está jugando: al volver al inicio
          if (!replaceAll(both, { ...link, rev: there.rev, sums, at: Date.now() }, { ...link, bad })) { this.trouble = 'malo'; return; }
          this.onChange();
          return;
        }
        Object.assign(link, { rev: there.rev, sums });
      }
      const mine = readAll();
      if (!isChanged(mine, sums)) break;
      there = await this.#ask(key, 'avance', { method: 'PUT', body: { base: link.rev, box: pack(mine, RELEASE), about: describeProgress(mine) } });
      if (there.taken) continue; // otro equipo guardó recién: se junta con eso
      Object.assign(link, { rev: there.rev, sums: sumsOf(mine) });
      break;
    }
    if (!same()) return;
    if (link.left) await this.#ask(link.left, 'salir', { method: 'POST' }).then(() => { delete link.left; }, (error) => { if (error.status) delete link.left; });
    // Con el código de sala, puesto aquí o en Online, se entra a la lista de la familia. Una vez por avance.
    const room = loadCode(), mark = `${key} ${room}`;
    if (room && link.joined !== mark) await this.#ask(key, 'jugadores', { method: 'POST', body: { code: room } }).then(() => { link.joined = mark; this.#rest = 0; }, (error) => { if (error.status === 403) link.joined = mark; });
    if (!same()) return;
    this.trouble = null;
    delete link.fresh;
    saveLink({ ...link, at: Date.now() });
    await this.#tell(key).catch(({ status }) => { if (status) this.#rest = Date.now() + REST; });
  }

  /** Envía el diario de lo que se juega (journal.js). El servicio lo recibe sólo de la familia: mientras tanto, o si es de una versión anterior, espera aquí. Si algo falla, el avance ya quedó guardado. */
  async #tell(key) {
    if (Date.now() < this.#rest) return;
    for (let i = 0, batch; i < BATCHES && loadLink()?.key === key && (batch = pending(loadJournal())); i++) {
      await this.#ask(key, 'diario', { method: 'POST', body: { device: loadDevice(), ...batch } });
      saveJournal(sent(loadJournal(), batch));
    }
  }

  /** Cómo van los que mostraron el código de sala: { players: [{ me, code, at, name, avatar, stars, lines, games, since, time, timed, played }] }. { closed } si falta mostrarlo aquí, y { error } si no se pudo. code: el que acaban de escribir. */
  async players(code) {
    const { key, at } = loadLink() ?? {}, show = (text) => this.#ask(key, 'jugadores', { method: 'POST', body: { code: text } });
    if (!at) return { error: 'Primero juega algo con conexión, para que tu avance quede en línea.' };
    try {
      if (code) { const out = await show(code); saveCode(code); this.#rest = 0; return out; }
      try { return await this.#ask(key, 'jugadores'); } catch (error) { if (error.status !== 403) throw error; }
      return loadCode() ? await show(loadCode()) : { closed: true };
    } catch ({ status }) {
      if (status === 403) return { closed: true, error: 'Ese no es el código de sala.' };
      return { error: status === 429 ? WAIT : 'Ahora no hay conexión. Prueba más tarde.' };
    }
  }

  /** De vez en cuando: al abrir, al salir de la app y al volver a ella o a la conexión, y cada dos minutos. */
  follow() {
    const now = () => this.sync();
    addEventListener('online', now);
    document.addEventListener('visibilitychange', now);
    setInterval(now, EVERY);
    now();
  }
}
