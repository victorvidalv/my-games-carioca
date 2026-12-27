// Los premios que la persona ya abrió: { mazos: [], medallas: [], canciones: [] }. Lo ganado que no esté aquí queda por abrir (rewards.js).
// canciones: las que ya se le anunciaron; suenan desde que se ganan.
const KINDS = ['mazos', 'medallas', 'canciones'];
const texts = (x) => (Array.isArray(x) ? [...new Set(x.filter((t) => typeof t === 'string'))] : []);

/** fresh: con qué se parte si no hay nada guardado. Lo que ya se tenía antes de que hubiera premios por abrir no se vuelve a regalar. */
export const cleanClaims = (saved, fresh = {}) => Object.fromEntries(KINDS.map((kind) => [kind, texts(saved ? saved[kind] : fresh[kind])]));
export const addClaims = (claims, kind, ids) => ({ ...claims, [kind]: texts([...claims[kind], ...ids]) });
