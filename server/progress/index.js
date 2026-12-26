// El módulo del avance: qué se puede pedir. Cómo se guarda está en store.js.
import { Stop } from '../app.js';
import { Progress } from './store.js';

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;

/** Lo que se cuenta a los demás: poco y corto, para que nadie llene la pantalla de otro. */
function cleanAbout(x) {
  if (!isMap(x) || typeof x.avatar !== 'string' || x.avatar.length > 30 || !isCount(x.stars) || !Array.isArray(x.lines) || x.lines.length > 4 || !x.lines.every((t) => typeof t === 'string' && t.length <= 80)) throw new Stop(400);
  return { avatar: x.avatar, stars: x.stars, lines: x.lines };
}

export function progress({ db, clock, players }) {
  const store = new Progress(db, clock);
  return {
    'GET /v1/avance': ({ player, url }) => ({ name: player.name, ...store.read(player.id, Number(url.searchParams.get('rev') ?? -1)) }),
    'PUT /v1/avance': ({ player, body }) => {
      if (!isMap(body) || !isCount(body.base) || !isMap(body.box) || !isMap(body.box.data)) throw new Stop(400);
      const out = store.write(player.id, body.base, body.box, cleanAbout(body.about));
      return [out.taken ? 409 : 200, { name: player.name, ...out }];
    },
    'GET /v1/jugadores': ({ player }) => ({ players: players.all().map((p) => ({ name: p.name, me: p.id === player.id, ...store.about(p.id) })).filter((p) => p.at) }),
  };
}
