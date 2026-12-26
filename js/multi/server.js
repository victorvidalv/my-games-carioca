// Dónde está el servidor de la sala. El código no va aquí ni en ninguna parte del juego: lo sabe el servidor (ROOM_CODE).
const HOME = 'https://t2g-my-game-carioca.v6qptm.easypanel.host';
/** '' si todavía no hay ninguno. Al probar en el propio computador es el que esté andando ahí (server/README.md). */
export const SERVER = globalThis.location?.hostname === 'localhost' ? 'http://localhost:8080' : HOME;
