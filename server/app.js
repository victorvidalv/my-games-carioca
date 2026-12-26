// La puerta de entrada: quién llama, cuánto puede pedir y a qué módulo va. No sabe qué hace cada módulo, ni ellos saben de HTTP.
import { createServer } from 'node:http';
import { Entry } from './entry.js';
import { Players } from './players.js';

export const MAX_BYTES = 1024 * 1024; // un avance pesa unos 30 KB

/** Con esto un módulo corta un pedido: throw new Stop(400). */
export class Stop extends Error { constructor(status) { super(String(status)); this.status = status; } }

async function readJson(req) {
  if (Number(req.headers['content-length']) > MAX_BYTES) throw new Stop(413);
  const parts = [];
  let size = 0;
  for await (const part of req) { if ((size += part.length) > MAX_BYTES) throw new Stop(413); parts.push(part); }
  try { return JSON.parse(Buffer.concat(parts)); } catch { throw new Stop(400); }
}

/**
 * origins: desde qué páginas se puede llamar.
 * modules: funciones que reciben { db, clock, players } y devuelven sus rutas: { 'GET /v1/algo': ({ player, url, body }) => respuesta, o [estado, respuesta] }.
 * A todas se entra con código; body está sólo en los PUT. Un módulo con conexiones en vivo se cuelga de `server`, y pregunta quién es a `entry`.
 */
export function createApp({ db, origins, modules, clock = Date.now, log = () => {} }) {
  const players = new Players(db), entry = new Entry({ players, origins, clock });
  const routes = Object.assign({}, ...modules.map((module) => module({ db, clock, players })));

  const enter = (req) => {
    const player = entry.open(/^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1], Entry.from(req));
    if (player.stop) throw new Stop(player.stop);
    return player;
  };
  async function answer(req) {
    const url = new URL(req.url, 'http://x'), route = `${req.method} ${url.pathname}`;
    if (route === 'GET /salud') { db.prepare('SELECT 1').get(); return { ok: true }; }
    if (!Object.hasOwn(routes, route)) throw new Stop(404);
    const player = enter(req); // antes de leer lo que manda
    return routes[route]({ player, url, body: req.method === 'PUT' ? await readJson(req) : undefined });
  }

  const server = createServer({ requestTimeout: 30000, headersTimeout: 10000 }, async (req, res) => {
    const { origin } = req.headers, allowed = entry.allows(origin);
    const reply = (status, body) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin',
        ...(allowed && { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, PUT', 'Access-Control-Max-Age': '86400' }),
        ...(status === 413 && { Connection: 'close' }),
      });
      res.end(body ? JSON.stringify(body) : undefined);
    };
    try {
      if (origin && !allowed) throw new Stop(403);
      if (req.method === 'OPTIONS') return reply(204);
      const out = await answer(req);
      reply(...(Array.isArray(out) ? out : [200, out]));
    } catch (error) {
      if (!(error instanceof Stop)) log(error);
      if (!res.headersSent) reply(error.status ?? 500, { error: error.status ?? 500 });
    }
  });
  return { server, players, entry };
}
