// El avance en línea: cada tanto, este equipo y el servidor de la casa (servidor/) quedan con lo mismo. No conoce la pantalla.
// Se juega siempre con lo guardado aquí: sin conexión, o si el servidor no contesta, no pasa nada y se intenta más tarde.
import { RELEASE } from './release.js';
import { isChanged, mergeProgress, sumsOf } from './merge.js';
import { cleanProgress, describeProgress, pack, unpack } from './progress.js';
import { loadLink, readAll, replaceAll, saveLink } from './storage.js';

const PATIENCE = 12000; // ms que se espera al servidor
const EVERY = 2 * 60 * 1000;
const TRIES = 3;

/** Lo que se pega es una sola línea: la dirección y la clave, `juego.ejemplo.cl/ABCD-EFGH-…`. Devuelve { url, key }, o null si no lo es. */
export function readCode(text) {
  const [, plain, host, key] = /^\s*(?:https:\/\/|(http:\/\/)(?=localhost[:/]|127\.))?([\w.-]+(?::\d+)?)\/([\w-]{16,64})\s*$/i.exec(text) ?? [];
  return host ? { url: `${plain ? 'http' : 'https'}://${host.toLowerCase()}`, key: key.toUpperCase() } : null;
}

class Refused extends Error { constructor(status) { super(`El servidor contestó ${status}`); this.status = status; } }

async function ask({ url, key }, path, body) {
  const r = await fetch(`${url}/v1/${path}`, {
    method: body ? 'PUT' : 'GET', headers: { Authorization: `Bearer ${key}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body),
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(PATIENCE),
  });
  if (!r.ok && r.status !== 409) throw new Refused(r.status);
  return { taken: r.status === 409, ...await r.json() };
}

const TROUBLE = { nuevo: 'Actualiza el juego para seguir guardando en línea', ajeno: 'El servidor contestó algo que no se entiende', malo: 'Lo que hay en línea no se pudo abrir en este equipo', codigo: 'El código ya no sirve', red: 'Se guarda en línea al volver la conexión' };
const troubleOf = ({ status }) => (status === 401 ? 'codigo' : status >= 400 && status < 429 ? 'ajeno' : 'red');

export class Cloud {
  trouble = null;
  busy = null;

  /** canChange(): ¿se puede cambiar el avance ahora? Sólo en el inicio, sin nada abierto. onChange(): el avance es otro, hay que volver a cargar. */
  constructor({ canChange, onChange }) { Object.assign(this, { canChange, onChange }); }

  /** { name, at, trouble }, o null si este equipo no está conectado. */
  status() {
    const link = loadLink();
    return link && { name: link.name, at: link.at, trouble: this.trouble && TROUBLE[this.trouble] };
  }

  /** De quién es un código: { link, name, stars } o { error }. No cambia nada todavía. */
  async check(text) {
    const code = readCode(text);
    if (!code) return { error: 'Ese código no está completo. Cópialo entero y pégalo de nuevo.' };
    try {
      const { name, box } = await ask(code, 'avance'), got = box && unpack(box, RELEASE);
      return { link: code, name, stars: got?.data ? describeProgress(got.data).stars : null };
    } catch (error) {
      if (error.status === 429) return { error: 'Demasiados intentos. Espera unos minutos.' };
      return { error: error.status === 401 ? 'Ese código no existe. Revisa que esté entero.' : 'No se pudo llegar al servidor. Revisa tu conexión y prueba de nuevo.' };
    }
  }

  /** Conecta este equipo. Lo de aquí y lo de allá se juntan. */
  async connect({ link, name }) {
    this.trouble = null;
    saveLink({ ...link, name, rev: 0, sums: null, at: null });
    await this.busy; // la de antes, si la había
    await this.sync(true);
  }
  /** Este equipo deja de guardar en línea. Lo de aquí y lo de allá quedan como están. */
  leave() { this.trouble = null; saveLink(null); }

  /** Iguala los dos lados. Uno a la vez. asked: lo acaba de pedir la persona. */
  sync(asked = false) { return this.busy ??= this.#sync(asked).catch((error) => { this.trouble = troubleOf(error); }).finally(() => { this.busy = null; }); }

  async #sync(asked) {
    const link = loadLink();
    if (!link || navigator.onLine === false) return;
    const same = () => loadLink()?.key === link.key; // mientras se esperaba pudieron desconectarlo
    let there = await ask(link, `avance?rev=${link.rev}`);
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
          if (!replaceAll(both, { ...link, name: there.name, rev: there.rev, sums, at: Date.now() }, { ...link, bad })) { this.trouble = 'malo'; return; }
          this.onChange();
          return;
        }
        Object.assign(link, { rev: there.rev, sums });
      }
      link.name = there.name;
      const mine = readAll();
      if (!isChanged(mine, sums)) break;
      there = await ask(link, 'avance', { base: link.rev, box: pack(mine, RELEASE), about: describeProgress(mine) });
      if (there.taken) continue; // otro equipo guardó recién: se junta con eso
      Object.assign(link, { rev: there.rev, sums: sumsOf(mine) });
      break;
    }
    if (!same()) return;
    this.trouble = null;
    saveLink({ ...link, at: Date.now() });
  }

  /** Cómo van todos: [{ name, me, at, avatar, stars, lines }]. */
  async players() { return (await ask(loadLink(), 'jugadores')).players; }

  /** De vez en cuando: al abrir, al salir de la app y al volver a ella o a la conexión, y cada dos minutos. */
  follow() {
    const now = () => this.sync();
    addEventListener('online', now);
    document.addEventListener('visibilitychange', now);
    setInterval(now, EVERY);
    now();
  }
}
