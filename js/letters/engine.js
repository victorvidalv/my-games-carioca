// El motor de las cartas de Tessa: cuál toca, cuándo llega y qué se contestó. No conoce la pantalla, los textos, el guardado ni el reloj: se los entregan. Lo usa sólo js/letters/index.js.
//   Lo guardado: { read: [{ at, reply, trip, recall }] }, una por carta leída y en orden.
//     at      cuándo se abrió · reply: el id de lo que se contestó, si se contestó
//     trip    { id, n }: en qué iba el Tour ese día, para saber qué se jugó después · recall: { kind, city, n }, lo que la carta recuerda, que ya no cambia
// La primera llega al terminar la primera ciudad del Tour, y cada una de las que siguen, al tercer día de haber abierto la anterior. Así nunca se juntan varias, y quien pasa un mes sin jugar no pierde ninguna.
// Se cuentan días del calendario, no horas: la que se abre el lunes en la noche trae la siguiente el jueves temprano.
export const WAIT = 3;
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
  ...(isMap(recall) && word(recall.kind) && { recall: { kind: recall.kind, ...(word(recall.city) && { city: recall.city }), ...(isCount(recall.n) && { n: recall.n }) } }),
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

/** En qué está el correo: { read: cuántas se han leído, waiting: el número de la que llegó y no se ha abierto, o null, days: cuántos días faltan para la próxima, o null si ya llegó o no hay más }. total: cuántas hay escritas. */
export function mailbox({ read }, { started, total, now }) {
  const n = read.length;
  if (n >= total || (!n && !started)) return { read: n, waiting: null, days: null };
  const days = n ? dayOf(read[n - 1].at) + WAIT - dayOf(now) : 0;
  return days > 0 ? { read: n, waiting: null, days } : { read: n, waiting: n, days: null };
}

/**
 * Lo más llamativo que pasó en el Tour desde la carta anterior, o null si no se jugó. trip: { id, form: el lugar en cada fecha, cities: sus id, place: el lugar final o null si sigue }.
 * before: en qué iba entonces. Sin eso, en la primera, cuenta sólo la última fecha, y nada si ese tour ya había terminado.
 */
export function recallOf(trip, before) {
  if (!trip?.form.length) return null;
  const { form, cities } = trip, all = form.length;
  const from = before ? (before.id === trip.id && before.n <= all ? before.n : 0) : trip.place ? all : all - 1, fresh = form.slice(from);
  if (!fresh.length) return null;
  if (trip.place) return { kind: trip.place === 1 ? 'campeona' : trip.place <= 3 ? 'podio' : 'final' };
  const wins = fresh.filter((p) => p === 1).length, best = Math.min(...fresh);
  if (wins > 1) return { kind: 'varias', n: wins };
  return { kind: ['gano', 'segunda', 'tercera'][best - 1], city: cities[from + fresh.lastIndexOf(best)] };
}

/** Abre la que llegó. */
export const openNext = ({ read }, trip, now) => {
  const recall = recallOf(trip, read.at(-1)?.trip);
  return { read: [...read, { at: now, ...(trip && { trip: { id: trip.id, n: trip.form.length } }), ...(recall && { recall }) }] };
};
/** Se puede contestar la última, y cambiar de idea hasta que se abra la siguiente. reply: null para no contestar. */
export function answer({ read }, reply) {
  if (!read.length) return { read };
  const { reply: _, ...last } = read.at(-1);
  return { read: read.with(-1, reply ? { ...last, reply } : last) };
}

/** Junta lo de dos equipos: una carta leída en cualquiera está leída. De la misma carta queda la que se abrió primero, y la respuesta que haya. Da igual en qué orden se junten. */
export function joinLetters(a, b) {
  const [x, y] = [cleanLetters(a).read, cleanLetters(b).read], order = (p, q) => p.at - q.at || (JSON.stringify(p) < JSON.stringify(q) ? -1 : 1);
  return { read: Array.from({ length: Math.max(x.length, y.length) }, (_, i) => {
    if (!x[i] || !y[i]) return x[i] ?? y[i];
    const [first, other] = [x[i], y[i]].sort(order), reply = first.reply ?? other.reply;
    return { ...first, ...(reply && { reply }) };
  }) };
}
