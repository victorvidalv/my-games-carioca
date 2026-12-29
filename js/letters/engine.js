// El motor de las cartas de Tessa: cuál toca, cuándo llega y qué se contestó. No conoce la pantalla, los textos, el guardado ni el reloj: se los entregan. Lo usa sólo js/letters/index.js.
//   Lo guardado: { read: [{ at, reply, trip, recall }] }, una por carta leída y en orden.
//     at      cuándo se abrió · reply: el id de lo que se contestó, si se contestó
//     trip    { id, n }: en qué iba el Tour ese día, para saber qué se jugó después
//     recall  lo que la carta recuerda del Tour, que ya no cambia: { kind, city, n } y, desde la 1.103, también { rival, next, after, line, then } (tour.js)
// La primera llega al terminar la primera ciudad del Tour, y cada una de las que siguen, el primer día de correo después de haber abierto la anterior: los martes y los viernes (Victor; js/week/calendar.js). Si no se abre, no llega otra. Así nunca se juntan varias, y quien pasa un mes sin jugar no pierde ninguna.
// Se cuentan días del calendario, no horas: la que se abre el jueves en la noche trae la siguiente el viernes temprano.
const DAY = 864e5;
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isDate = (x) => Number.isSafeInteger(x) && x > 0;
const isCount = (x) => Number.isSafeInteger(x) && x >= 0;
const word = (x) => typeof x === 'string' && /^[\w-]{1,30}$/.test(x);

/** El día del calendario, en la hora del equipo, contado de corrido. */
const dayOf = (ms) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };

const cleanOne = ({ at, reply, trip, recall }) => ({
  at,
  ...(word(reply) && { reply }),
  ...(isMap(trip) && word(trip.id) && isCount(trip.n) && { trip: { id: trip.id, n: trip.n } }),
  ...(isMap(recall) && word(recall.kind) && { recall: { kind: recall.kind, ...(word(recall.city) && { city: recall.city }), ...(isCount(recall.n) && { n: recall.n }), ...Object.fromEntries(['rival', 'next', 'after'].filter((k) => word(recall[k])).map((k) => [k, recall[k]])), ...Object.fromEntries(['line', 'then'].filter((k) => isCount(recall[k])).map((k) => [k, recall[k]])) } }),
});
/** Lo guardado, o lo que se pueda salvar de él: hasta la primera carta que no se entienda. */
export function cleanLetters(saved) {
  const list = Array.isArray(saved?.read) ? saved.read : [], bad = list.findIndex((x) => !isMap(x) || !isDate(x.at));
  return { read: (bad < 0 ? list : list.slice(0, bad)).map(cleanOne) };
}

/** Si la fecha del equipo se atrasó, la última carta quedó «en el futuro» y la próxima no llegaría nunca: se cuenta desde hoy. Devuelve lo mismo si no hay nada que corregir. */
export function mend(letters, now) {
  const last = letters.read.at(-1);
  return !last || dayOf(last.at) <= dayOf(now) ? letters : { read: letters.read.with(-1, { ...last, at: now }) };
}

/** Qué hay en el buzón: { read: cuántas se han leído, waiting: cuántas hay por abrir, 1 o 0 }. total: cuántas hay escritas. came(antes, ahora): si pasó el correo desde entonces. */
export function mailbox({ read }, { started, total, now, came }) {
  const n = read.length, due = n ? came(read[n - 1].at, now) : started;
  return { read: n, waiting: n < total && due ? 1 : 0 };
}

const ending = (place) => (place === 1 ? 'campeona' : place <= 3 ? 'podio' : 'final');
/**
 * Lo más llamativo que pasó en el Tour desde la carta anterior: { kind, city, rival, n, next: la próxima ciudad, after: qué viene (tour.js) }, sin lo que no se sepa; o null.
 * trip: { id, form: el lugar en cada fecha, cities: sus id, rivals: a quién se nombra de cada fecha, o null, place: el lugar final o null si sigue, last: el tour anterior, { id, n, place, city: la última donde se jugó }, o null }.
 * before: { trip, recall } de la carta anterior. Sin eso, en la primera, cuenta sólo la última fecha, y nada si ese tour ya había terminado.
 */
export function recallOf(trip, before) {
  if (!trip) return null;
  const { form, cities, place, last } = trip, all = form.length, was = before?.trip, next = place ? null : cities[all], tell = (kind, more, after) => Object.fromEntries(Object.entries({ kind, ...more, next, after }).filter(([, x]) => x));
  // Entre las dos cartas se terminó un tour y se empezó otro.
  if (was && was.id !== trip.id && last?.place && !(last.id === was.id && was.n >= last.n)) return tell(ending(last.place), {}, 'otro');
  const from = was ? (was.id === trip.id && was.n <= all ? was.n : 0) : place ? all : all - 1, fresh = form.slice(Math.max(0, from));
  if (!fresh.length) { // no se jugó: se acuerda una vez, y si sigue sin jugar no insiste
    const city = all ? cities[all - 1] : last?.city;
    return was && city && before.recall?.kind !== 'quieta' ? tell('quieta', { city }, place ? 'fin' : 'calma') : null;
  }
  if (place) return tell(ending(place), {}, 'fin');
  const wins = fresh.filter((p) => p === 1).length, best = Math.min(...fresh), d = from + fresh.lastIndexOf(best);
  return tell(wins > 1 ? 'varias' : ['gano', 'segunda', 'tercera'][best - 1], { city: cities[d], ...(wins > 1 ? { n: wins } : { rival: trip.rivals?.[d] }) }, 'sigue');
}

/** Abre la que llegó. words(recuerdo, leídas): le elige las palabras. */
export const openNext = ({ read }, trip, now, words = (x) => x) => {
  const recall = recallOf(trip, read.at(-1));
  return { read: [...read, { at: now, ...(trip && { trip: { id: trip.id, n: trip.form.length } }), ...(recall && { recall: words(recall, read) }) }] };
};
/** Se puede contestar la última, y cambiar de idea hasta que se abra la siguiente. reply: null para no contestar. */
export function answer({ read }, reply) {
  if (!read.length) return { read };
  const { reply: _, ...last } = read.at(-1);
  return { read: read.with(-1, reply ? { ...last, reply } : last) };
}

/** Junta lo de dos equipos: una carta leída en cualquiera está leída. De la misma carta queda la que se abrió primero y, si es la misma, la que no perdió nada en una versión anterior; y la respuesta que haya. Da igual en qué orden se junten. */
export function joinLetters(a, b) {
  const [x, y] = [cleanLetters(a).read, cleanLetters(b).read], size = (x) => JSON.stringify(x.recall ?? '').length, order = (p, q) => p.at - q.at || size(q) - size(p) || (JSON.stringify(p) < JSON.stringify(q) ? -1 : 1);
  return { read: Array.from({ length: Math.max(x.length, y.length) }, (_, i) => {
    if (!x[i] || !y[i]) return x[i] ?? y[i];
    const [first, other] = [x[i], y[i]].sort(order), reply = first.reply ?? other.reply;
    return { ...first, ...(reply && { reply }) };
  }) };
}
