// La voz de Tessa, la coach del Tour: exclamaciones cortas, por ocasión. Los audios están en voice/y-*.m4a, uno por frase.
// En las conversaciones acompañan a la línea que se lee (tessa/coach.js dice cuál); en la mesa salen con su retrato (tessa/cheer.js dice cuándo).
import { besideLines } from './beside-lines.js';

export const TESSA = {
  // Conversaciones
  soy: { 'soy-tessa': '¡Hola! Soy Tessa.', 'soy-yo': '¡Soy yo, Tessa!' },
  llega: { llegaste: '¡Llegaste!', hola: '¡Hola, hola!', 'por-fin': '¡Por fin!', 'mira-quien': '¡Mira quién llegó!' },
  ciudad: { 'me-gusta': 'Me gusta aquí.', 'que-lindo': '¡Qué lindo!', 'que-vista': '¡Qué vista!' },
  frio: { frio: 'Brrr, ¡qué frío!' },
  calor: { calor: 'Uf, qué calor.' },
  lluvia: { paraguas: '¡Saca el paraguas!' },
  traje: { 'que-tal': '¿Qué tal estoy?' },
  libreta: { mmm: 'Mmm…', 'a-ver': 'A ver, a ver…', escucha: 'Escucha esto.' },
  consejo: { anota: 'Anota.', escucha: 'Escucha esto.' },
  peligro: { ojo: '¡Ojo!', ay: 'Ay, ay, ay…', nervios: '¡Qué nervios!' },
  animo: { animo: '¡Ánimo!', concentracion: 'Concentración.', 'tu-puedes': '¡Tú puedes!' },
  gana: { ganaste: '¡Ganaste!', si: '¡Sí, sí, sí!', 'lo-sabia': '¡Lo sabía!', saltando: '¡Estoy saltando!' },
  segundo: { bien: '¡Bien, bien!', 'bien-jugado': '¡Muy bien jugado!' },
  tercero: { arriba: 'Arriba ese ánimo.', 'ya-vendra': 'Ya vendrá.' },
  viaje: { 'nos-vamos': '¡Nos vamos!', maletas: '¡Maletas listas!', partimos: '¡Arriba, que partimos!' },
  campeon: { 'lo-lograste': '¡Lo lograste!' },
  // En la mesa. Al sumar una frase, su pose va en FACES (tessa/cheer.js).
  volando: { 'tan-rapido': '¡Tan rápido! ¡Guau!', recien: '¡Recién repartieron!', 'no-lo-creo': '¡No lo puedo creer!', 'ni-yo-la-vi': '¡Ni yo la vi venir!' },
  abre: { primero: '¡Bajaste primero!', abriste: '¡Abriste la mesa!', bajada: '¡Qué buena bajada!' },
  baja: { bajada: '¡Qué buena bajada!', 'asi-se-juega': '¡Así se juega!', eso: '¡Eso!', bravo: '¡Bravo!', 'que-mano': '¡Qué mano, por favor!', 'no-lo-creo': '¡No lo puedo creer!', lapiz: '¡Se me cayó el lápiz!' },
  casi: { poquito: '¡Falta poquito!', 'ya-casi': '¡Ya casi, ya casi!', 'no-puedo-mirar': '¡No puedo ni mirar!', viene: '¡Se viene, se viene!', 'nadie-respire': 'Nadie respire.', dedos: '¡Ya crucé los dedos!', tiembla: '¡Me tiembla la libreta!' },
  ultima: { 'la-ultima': '¡La última, con todo!', disfrutar: '¡La última, y a disfrutar!', 'ultimo-esfuerzo': '¡El último esfuerzo!', 'tu-puedes': '¡Tú puedes!' },
  mitad: { mitad: '¡Mitad de camino!', 'otra-mitad': '¡Vamos por la otra mitad!' },
  primero: { 'vas-primero': '¡Vas primero!', 'vas-ganando': 'Vas ganando. ¡Shhh!', 'no-aflojes': 'Sigue así, ¡no aflojes!', salsa: '¡Estás en tu salsa!' },
  remontar: { 'a-remontar': '¡A remontar!', 'se-da-vuelta': '¡Vamos, que se da vuelta!', 'sin-rendirse': '¡No te rindas!', confio: 'Yo confío en ti.', contigo: 'Contigo hasta el final.', salimos: '¡De esta salimos!' },
  racha: { 'otra-igual': '¡Vamos por otra igual!', 'con-todo': '¡Vienes con todo!', 'quien-te-pare': '¡No hay quien te pare!', 'que-ronda': '¡Qué ronda la tuya!', 'ni-me-creo': '¡Todavía no me lo creo!' },
  revancha: { 'ya-paso': 'Ya pasó. ¡Vamos con esta!', nuestra: 'Esta ronda es nuestra.', 'es-ahora': '¡La revancha es ahora!', 'esa-ya-se-fue': 'Esa ya se fue. Respira.', 'nos-toca': '¡Ahora nos toca!', borron: 'Borrón y baraja nueva.' },
  calma: { calma: 'Calma, todavía se puede.', 'nadie-se-rinde': 'Aquí nadie se rinde.', 'yo-sigo': 'Yo sigo contigo.', respira: 'Respira hondo.', 'paso-a-paso': 'Paso a paso.', animo: '¡Ánimo!', concentracion: 'Concentración.' },
  // Sólo los sábados, cuando está al lado de la mesa (BESIDE, en tessa/cheer.js)
  bajaron: { 'que-se-bajen': 'Que se bajen. ¡Esto sigue!', ay: 'Ay, ay, ay…' },
  'les-queda': { 'le-queda-una': '¡Le queda una! ¡Ojo!', nervios: '¡Qué nervios!', ojo: '¡Ojo!' },
  mazo: { 'se-acabo-el-mazo': '¡Se acabó el mazo! ¡Qué ronda!' },
  larga: { 'ronda-larga': '¡Qué ronda más larga!', unas: '¡Me como las uñas!', 'quien-baja': '¿Quién se baja primero?', 'dar-algo': '¡Me va a dar algo!' },
};
export const tessaLines = (occasion) => Object.entries(TESSA[occasion]).map(([id, text]) => ({ id, text, file: `voice/y-${id}.m4a` }));

const REST = 15; // después de decir una, cuántas otras tienen que pasar antes de que vuelva
/** La que hace más tiempo no dice; o null si todas están muy frescas: mejor callar que repetir. used: los id ya dichos, del más antiguo al más reciente. beside: también lo que sólo dice al lado de una mesa, los sábados. */
export function pickTessa(occasion, used, rng = Math.random, beside = false) {
  const age = (x) => { const i = used.lastIndexOf(x.id); return i < 0 ? Infinity : used.length - 1 - i; };
  const able = [...(TESSA[occasion] ? tessaLines(occasion) : []), ...(beside ? besideLines(occasion) : [])].filter((x) => age(x) >= REST), oldest = Math.max(...able.map(age)), best = able.filter((x) => age(x) === oldest);
  return best[Math.floor(rng() * best.length)] ?? null;
}
