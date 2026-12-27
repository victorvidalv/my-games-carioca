// Los premios que la persona ya abrió: { mazos: [], medallas: [], canciones: [] }. Lo ganado que no esté aquí queda por abrir (rewards.js).
// canciones: las que ya se le anunciaron; suenan desde que se ganan.
const KINDS = ['mazos', 'medallas', 'canciones'];
const texts = (x) => (Array.isArray(x) ? [...new Set(x.filter((t) => typeof t === 'string'))] : []);

/** Los mazos de antes de que hubiera premios por abrir: a quien ya los tenía no se le vuelven a regalar. Los que se suman después sí llegan como premio. */
const OLD_DECKS = ['clasico', 'caballeros', 'nordicos', 'samurai', 'faraones'];

/** fresh: con qué se parte si no hay nada guardado. */
export const cleanClaims = (saved, fresh = {}) => Object.fromEntries(KINDS.map((kind) => [kind, texts(saved ? saved[kind] : fresh[kind])]));
/** Lo que da por abierto un avance de antes de los premios. kept: los mazos que ya tenía. */
export const oldClaims = (kept) => ({ mazos: texts(kept).filter((id) => OLD_DECKS.includes(id)) });
export const addClaims = (claims, kind, ids) => ({ ...claims, [kind]: texts([...claims[kind], ...ids]) });
