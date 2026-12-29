// Las imágenes de Tessa, en img/league. En las conversaciones sale de medio cuerpo: tessa-<expresión>.webp con su ropa de siempre y tessa-<traje>-<expresión>.webp con la de
// cada clima (wear en tessa/cities.js). En la mesa sale en un retrato chico, con poses que sólo se ven ahí: mesa-<pose>.webp y mesa-<traje>-<pose>.webp.
// En una misma conversación nunca cambia de traje: si a uno le falta la expresión, usa la más parecida que sí tenga.
export const LOOKS = {
  normal: ['hola', 'abrazo', 'consejo', 'piensa', 'libreta', 'muestra', 'alerta', 'reves', 'decidida', 'gana', 'punta', 'pulgar', 'animo', 'nervios', 'campeon', 'megafono', 'aplauso', 'sorpresa', 'despedida'],
  ...Object.fromEntries(['abrigo', 'lluvia', 'calor'].map((wear) => [wear, ['hola', 'traje', 'consejo', 'piensa', 'libreta', 'muestra', 'alerta', 'nervios', 'decidida', 'gana', 'pulgar', 'animo']])),
  ...Object.fromEntries(['viaje', 'tejido'].map((wear) => [wear, ['hola', 'traje', 'consejo', 'piensa', 'libreta', 'muestra', 'alerta', 'nervios', 'decidida', 'gana', 'pulgar', 'animo', 'recuerda', 'foto', 'lista', 'mapa', 'bolso', 'confidencia', 'emocion', 'risa', 'cuenta', 'postal', 'camara', 'hombros']])),
  gala: ['hola', 'traje', 'consejo', 'piensa', 'libreta', 'muestra', 'nervios', 'decidida', 'gana', 'pulgar', 'animo', 'campeon'],
};
/** Dos imágenes para lo mismo: se turnan, así lo que más dice no sale siempre igual. */
const TWIN = { hola: 'abrazo', consejo: 'piensa', libreta: 'muestra' };
/** Para cada expresión, las que se le parecen, de más a menos: para cuando falta y para no mostrar la misma dos líneas seguidas. */
const NEAR = {
  hola: ['traje', 'pulgar', 'gana'], consejo: ['libreta', 'decidida', 'pulgar'], piensa: ['consejo', 'libreta', 'nervios'], muestra: ['libreta', 'consejo', 'pulgar'], libreta: ['consejo', 'pulgar', 'hola'], alerta: ['nervios', 'consejo', 'decidida'],
  reves: ['consejo', 'libreta', 'alerta'], decidida: ['animo', 'consejo', 'gana'], gana: ['punta', 'pulgar', 'campeon', 'hola'], punta: ['gana', 'pulgar', 'decidida'],
  pulgar: ['hola', 'gana', 'consejo'], animo: ['decidida', 'pulgar', 'consejo'], nervios: ['alerta', 'animo', 'consejo'], campeon: ['gana', 'punta', 'pulgar'], traje: ['hola', 'pulgar', 'consejo'],
  megafono: ['gana', 'punta', 'decidida'], aplauso: ['gana', 'pulgar', 'campeon'], sorpresa: ['gana', 'pulgar', 'animo'], despedida: ['hola', 'pulgar', 'gana'],
  recuerda: ['consejo', 'hola', 'libreta'], foto: ['libreta', 'pulgar', 'animo'], lista: ['libreta', 'pulgar', 'consejo'], mapa: ['libreta', 'consejo', 'decidida'], bolso: ['nervios', 'consejo', 'libreta'], confidencia: ['animo', 'nervios', 'hola'],
  emocion: ['animo', 'hola', 'pulgar'], risa: ['gana', 'pulgar', 'hola'], cuenta: ['consejo', 'libreta', 'pulgar'], postal: ['libreta', 'hola', 'gana'], camara: ['pulgar', 'gana', 'hola'], hombros: ['animo', 'pulgar', 'consejo'],
};
export const MOODS = Object.keys(NEAR);
const dress = (wear) => (LOOKS[wear] ? wear : 'normal');
const file = (kind, wear, name) => `img/league/${kind}-${wear === 'normal' ? '' : `${wear}-`}${name}.webp`;

/** Las imágenes de una conversación, una por expresión pedida. turn: qué número de conversación es, para que no partan todas con la misma de las dos. */
export function looks(moods, wear = 'normal', turn = 0) {
  const kit = dress(wear), has = LOOKS[kit], shown = [];
  return moods.map((mood) => {
    const same = [mood, TWIN[mood]].filter((x) => has.includes(x)), last = shown.at(-1);
    if (turn % 2) same.reverse();
    const next = same.find((x) => !shown.includes(x)) ?? same.find((x) => x !== last) ?? NEAR[mood].find((x) => has.includes(x) && x !== last) ?? same[0];
    shown.push(next);
    return file('tessa', kit, next);
  });
}
export const look = (mood, wear) => looks([mood], wear)[0];

/** Las de la mesa: se tapa los ojos, cruza los dedos, pide silencio, grita, celebra, se asombra, respira hondo, se come las uñas y te apunta. Qué pose va con cada frase lo dice tessa/cheer.js. */
export const POSES = ['ojos', 'dedos', 'silencio', 'grito', 'bravo', 'asombro', 'respira', 'unas', 'confio'];
export const pose = (name, wear) => file('mesa', dress(wear), name);
