// Elige qué frase se dice en una escena, sin repetir lo que ya se oyó, tampoco en partidas anteriores.
import { SCENES } from './scenes.js';
import { VOICES, BASE } from '../people/voices/index.js';

export const MAX_LENGTH = 36;
const REST = 120; // frases distintas que tienen que pasar antes de volver a oír una: unas cuatro partidas
const KEPT = 12000; // todas las frases del juego y algo más
const NEAR = 8;   // entre las últimas, tampoco dos que partan igual
const OWN = .8;   // si hay algo propio que decir, casi siempre se prefiere a lo que diría cualquiera

// De a dos no hay a quién más hablarle: estas frases suponen una mesa con más gente o le avisan a otro de lo que hace la persona.
const CROWD = new RegExp(`(?<!\\p{L})(${[
  'todos|todas|ustedes|alguien|los demás|nosotros|que nadie|déjanos|nos (ganaste|cuentas)|te (estamos|esperamos|vamos|vemos|guardamos)|les|los hice|salón|quién (viene después|baila)|apuesten',
  'miren|imaginen|adivinen|vigilen|hagan|dejen|se dejan|déjenme|permítanme|permiten|barajen|síganme|sigan|pasen|quiten|apuren|respiren|traigan|botan|vieron|extrañaban|pueden|(ahí|ya) tienen',
  'cambien|despierten|hablen|cuenten|arrepientan|revisen|guarden|descorchen|avisen|empujen|recuerdan|vayan|apaguen|descuéntenlo|esperaban|corremos|éramos',
  'reuní|se llevan|suenen|preparen|observen|pidan|bajen|tiren|suban|disculpen|activen|bloqueen|llamen|borren|pongan|dudaban|tesoros|están en|bienvenidos|cuiden|señoras|denme|vengan|oyen|oyeron|se maree|dobla|¿ven',
  'admir(en|arme)|estornuden|pestañeen|aplaudan|mírenme|tomen|esperen|saquen|besen|arrodíllense|recorten|abran|pónganse|sujeten|toquen|se r(ían|íen)|métanle|cierren|acérquense|devuelvan|suelten|griten|dónde dejan|intenten|comenten|levanten|señores|riéndose|ganarles',
  'se llevó|quién me sigue|se prendió|{tu} (va arriba|ya guarda)|frenar a {tu}|ojo con lo que toma|ojo, (a|que) {tu}|no le daría esa|dile a {tu}',
].join('|').replaceAll('{tu}', '\\{tu\\}')})(?!\\p{L})`, 'iu');
// Quien trata de usted (usted, en su voz) no dice estas: tutean. Prefiere pecar de más: lo que se descarta es sólo de lo que diría cualquiera.
const TUTEO = new RegExp(`(?<![\\p{L}{])(${[
  'tú|te|ti|tus?|contigo|tuy[oa]s?|\\p{L}+[ai]ste(la|lo|s)?|\\p{L}+(abas|ías)',
  'eres|estás|vas|vienes|tienes|puedes|quieres|sigues|traes|haces|ves|bajas|subes|botas|ganas|armas|mejoras|aflojas|llevas|juegas|sientes|cuentas|defiendes|escondes|sabes|vuelves|das|piensas|dices|pasas|debes|cuidas|asustas|dejas|crees|andas|cierras|alcanzas|prefieres|coleccionas|verás|tardaras|\\p{L}+rte',
  'aflojes|disfrutes|celebra|quites|asustes|mires|rindas|quejes|botes|avises|arrepientas|confíes|celebres|digas|hables|apures|des|acuerdas',
  'mira|bota|sigue|pasa|deja|cuida|disfruta|respira|aguanta|vuelve|levanta|oye|dime|guarda|anota|dale|presta|usa|avisa|habla|aprovecha|reparte|cierra|gana el torneo|ven para|tranqui',
  'déjame|déjanos|cuéntame|dímelo|piénsal[oa]|tómate|bájate|enséñame|perdóname|créeme',
].join('|')})(?!\\p{L})`, 'iu');
const opening = (text) => text.toLowerCase().replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/).slice(0, 2).join(' ');

const inScene = (x) => [...(x.lines ?? []), ...(x.answers ?? []).flatMap((a) => a.lines)];
const inVoice = (v) => Object.values(v.lines ?? {}).flat();
/** Todo lo que alguien puede llegar a decir. */
export const allPhrases = ({ scenes = SCENES, base = BASE, voices = VOICES } = {}) => [...scenes.flatMap(inScene), ...Object.values(base).flatMap(inVoice),
  ...Object.values(voices).flatMap((m) => [...Object.values(m.common ?? {}).flat(), ...Object.values(m.cup ?? {}).flat(), ...(m.chats ?? []).flatMap(inScene), ...Object.values(m.cast).flatMap(inVoice)])];

/**
 * Lo guardado, de la más antigua a la más reciente, sin nada roto ni repetido. Lo que no es de la mesa que se abre se conserva igual: es de otro modo, y al volver a él
 * tiene que saberse que ya se oyó. Las que ya no existen no estorban, y el tope impide que se junten para siempre.
 */
export const cleanMemory = (saved) => (Array.isArray(saved) ? [...new Set(saved)].filter((t) => typeof t === 'string').slice(-KEPT) : []);

/**
 * pools: { own, common, ownWide, commonWide }: lo propio de quien habla y lo de cualquiera, para esta escena y para la más general que la contiene.
 * usted: quien habla trata de usted. names: lo que se puede reemplazar entre llaves. null si todo lo que calza se oyó hace poco: mejor callar que repetir.
 */
export function pick(pools, names, { used, crowd, usted = false, rng }) {
  // Una frase con un nombre o un número que no se sabe no se puede decir.
  const usable = (list) => list.filter((t) => (crowd || !CROWD.test(t)) && !(usted && TUTEO.test(t)) && [...t.matchAll(/\{(\w+)\}/g)].every((m) => names[m[1]]));
  const near = new Set(used.slice(-NEAR).map(opening)), heard = new Set(used);
  const vary = (list) => { const other = list.filter((t) => !near.has(opening(t))); return other.length ? other : list; };
  const any = (list) => list[Math.floor(rng() * list.length)];
  const fresh = (list) => usable(list).filter((t) => !heard.has(t));
  const either = (a, b, chance) => (a.length && (!b.length || rng() < chance) ? a : b);
  const exact = either(fresh(pools.own), fresh(pools.common), OWN), wide = either(fresh(pools.ownWide), fresh(pools.commonWide), OWN);
  const pool = either(exact, wide, .7);
  if (pool.length) return any(vary(pool));
  // Se acabaron las nuevas: vuelve una de las que llevan más tiempo sin oírse, al azar para que no salgan siempre en el mismo orden.
  const rested = usable(Object.values(pools).flat()).map((t) => [used.indexOf(t), t]).filter(([at]) => used.length - at > REST).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
  return rested.length ? any(vary(rested.slice(0, Math.ceil(rested.length / 3)))) : null;
}

/** La frase con sus nombres puestos, y con mayúscula aunque parta con ¡ o ¿. */
export const fill = (line, names) => line.replace(/\{(\w+)\}/g, (_, k) => names[k]).replace(/^[¡¿…\s]*\p{L}/u, (c) => c.toUpperCase());
