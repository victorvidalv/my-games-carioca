// Dónde está el servicio (server/). Lo usan el avance en línea y el multijugador. En este computador, el que se prueba aquí mismo.
const here = /^(localhost|127\.0\.0\.1|.+\.localhost)$/.test(globalThis.location?.hostname ?? '');
export const SERVER = here ? 'http://localhost:8080' : 'https://t2g-my-game-carioca.v6qptm.easypanel.host';
