// Las imágenes de Tessa: img/league/tessa-<expresión>.webp con su ropa de siempre y tessa-<traje>-<expresión>.webp con la de cada clima (wear en talk/cities.js).
// En una misma conversación nunca cambia de traje: si a uno le falta la expresión, usa la más parecida que sí tenga.
export const LOOKS = {
  normal: ['hola', 'consejo', 'libreta', 'alerta', 'reves', 'decidida', 'gana', 'punta', 'pulgar', 'animo', 'nervios', 'campeon', 'megafono', 'aplauso', 'sorpresa', 'despedida'],
  ...Object.fromEntries(['abrigo', 'lluvia', 'calor'].map((wear) => [wear, ['hola', 'traje', 'consejo', 'libreta', 'alerta', 'decidida', 'gana', 'pulgar', 'animo']])),
  gala: ['traje', 'consejo', 'libreta', 'nervios', 'decidida', 'gana', 'pulgar', 'animo', 'campeon'],
};
/** Para cada expresión, las que se le parecen, de más a menos: para cuando falta y para no mostrar la misma dos líneas seguidas. */
const NEAR = {
  hola: ['traje', 'pulgar', 'gana'], consejo: ['libreta', 'decidida', 'pulgar'], libreta: ['consejo', 'pulgar', 'hola'], alerta: ['nervios', 'consejo', 'decidida'],
  reves: ['consejo', 'libreta', 'alerta'], decidida: ['animo', 'consejo', 'gana'], gana: ['punta', 'pulgar', 'campeon', 'hola'], punta: ['gana', 'pulgar', 'decidida'],
  pulgar: ['hola', 'gana', 'consejo'], animo: ['decidida', 'pulgar', 'consejo'], nervios: ['alerta', 'animo', 'consejo'], campeon: ['gana', 'punta', 'pulgar'], traje: ['hola', 'pulgar', 'consejo'],
  megafono: ['gana', 'punta', 'decidida'], aplauso: ['gana', 'pulgar', 'campeon'], sorpresa: ['alerta', 'gana', 'nervios'], despedida: ['hola', 'pulgar', 'gana'],
};
export const MOODS = Object.keys(NEAR);
const file = (wear, mood) => `img/league/tessa-${wear === 'normal' ? '' : `${wear}-`}${mood}.webp`;

/** Las imágenes de una conversación, una por expresión pedida. */
export function looks(moods, wear = 'normal') {
  const kit = LOOKS[wear] ? wear : 'normal', has = LOOKS[kit];
  let last = null;
  return moods.map((mood) => {
    const able = [mood, ...NEAR[mood]].filter((x) => has.includes(x));
    last = able.find((x) => x !== last) ?? able[0] ?? has[0];
    return file(kit, last);
  });
}
export const look = (mood, wear) => looks([mood], wear)[0];
