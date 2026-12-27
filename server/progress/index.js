// El módulo del avance: qué se puede pedir. De quién es cada uno está en owners.js; cómo se guarda, en store.js, y el diario de lo que se juega, en journal.js.
import { Stop } from '../app.js';
import { Limit } from '../limits.js';
import { Journal } from './journal.js';
import { Owners } from './owners.js';
import { Progress } from './store.js';

const MINUTE = 60 * 1000, DAY = 24 * 60 * MINUTE;
const stop = (status) => { throw new Stop(status); };
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const cleanName = (x) => (typeof x === 'string' ? [...x.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').trim()].slice(0, 20).join('') : '');

/** Una fecha que ya pasó, o null: el reloj de un equipo puede estar adelantado. */
const past = (x, now) => (isCount(x) && x > 0 ? Math.min(x, now) : null);

/** Lo que se cuenta a los demás: poco y corto, para que nadie llene la pantalla de otro. */
function cleanAbout(x, now) {
  if (!isMap(x) || typeof x.avatar !== 'string' || x.avatar.length > 30 || !isCount(x.stars) || !Array.isArray(x.lines) || x.lines.length > 4 || !x.lines.every((t) => typeof t === 'string' && t.length <= 80)) stop(400);
  // Hasta la 1.63 no venían las partidas, y hasta la 1.77, el tiempo: en null es que no se sabe, no que sean cero.
  return { name: cleanName(x.name), avatar: x.avatar, stars: x.stars, lines: x.lines, games: isCount(x.games) ? x.games : null, since: past(x.since, now), time: isCount(x.time) ? x.time : null, timed: past(x.timed, now), played: past(x.played, now) };
}

export function progress({ db, clock, entry }) {
  const owners = new Owners(db, clock), store = new Progress(db, clock), journal = new Journal(db, clock);
  const wrong = new Limit(20, 15 * MINUTE, clock); // códigos que no existen, por dirección
  const asks = new Limit(60, MINUTE, clock); // pedidos, por avance
  const births = new Limit(8, DAY, clock), allBirths = new Limit(40, DAY, clock); // avances nuevos, por dirección y entre todas

  /** De quién es ese código. Quien tiene uno bueno entra siempre: con un billón de combinaciones, el límite es sólo para que no molesten. */
  const who = (key, from) => {
    const owner = owners.find(key);
    if (!owner) stop(wrong.take(from) ? 401 : 429);
    return asks.take(owner.id) ? owner : stop(429);
  };
  const create = (key, from) => (births.take(from) && allBirths.take('') && owners.add(key)) || stop(429);
  const family = (id) => ({ players: owners.family().map((x) => ({ me: x.id === id, code: x.shown, ...store.about(x.id) })).filter((x) => x.at) });

  return {
    'GET /v1/avance': ({ url, key, from }) => {
      const { id } = who(key, from);
      owners.move(id, false); // alguien lo sigue usando
      return { about: store.about(id), ...store.read(id, Number(url.searchParams.get('rev') ?? -1)) };
    },
    /** El primero que se guarda con un código nuevo lo estrena. */
    'PUT /v1/avance': async ({ key, from, body }) => {
      const { base, box, about } = await body() ?? {};
      if (!isCount(base) || !isMap(box) || !isMap(box.data)) stop(400);
      const said = cleanAbout(about, clock()), { id } = base > 0 || owners.find(key) ? who(key, from) : create(key, from);
      const out = store.write(id, base, box, said);
      return [out.taken ? 409 : 200, out];
    },
    /** Lo jugado en ese equipo desde la última vez. Se recibe sólo de la familia: el juego es público, y de los demás no hace falta saber nada. */
    'POST /v1/diario': async ({ key, from, body }) => {
      const { id, family } = who(key, from);
      if (!family) stop(403);
      return journal.write(id, await body() ?? {}) ? {} : stop(400);
    },
    /** Ese equipo sigue con otro código. */
    'POST /v1/salir': ({ key, from }) => { owners.move(who(key, from).id, true); return {}; },
    'GET /v1/jugadores': ({ key, from }) => { const x = who(key, from); return x.family ? family(x.id) : stop(403); },
    /** Con el código de sala se ve a los demás, y ellos a uno: cómo va y con qué código se abre su avance. */
    'POST /v1/jugadores': async ({ key, from, body }) => {
      const { id } = who(key, from), refused = entry.open((await body())?.code, from).stop;
      if (refused) stop(refused === 401 ? 403 : refused);
      owners.join(id, key);
      return family(id);
    },
  };
}
