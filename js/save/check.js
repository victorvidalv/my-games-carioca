// Lo que se pregunta de un dato guardado antes de usarlo.
export const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
export const texts = (x) => Array.isArray(x) && x.every((t) => typeof t === 'string');
