// La puerta de entrada: desde dónde se puede llamar, cuánto se puede mandar y a qué módulo va. No sabe qué hace cada módulo, ni ellos saben de HTTP.
import { createServer } from 'node:http';
import { Entry } from './entry.js';

export const MAX_BYTES = 256 * 1024; // un avance pesa unos 30 KB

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
 * code: el código de sala. origins: desde qué páginas se puede llamar. about: lo que /salud cuenta de esta versión (version.js).
 * modules: funciones que reciben { db, clock, entry } y devuelven sus rutas: { 'GET /v1/algo': ({ url, key, from, body }) => respuesta, o [estado, respuesta] }.
 * key es lo que viene como «Bearer», y quién es lo decide cada módulo; from, la dirección de quien llama; body(), lo que manda: se lee recién cuando ya se sabe que puede.
 * Un módulo con conexiones en vivo se cuelga de `server`. Quien pide el código de sala se lo pregunta a `entry`.
 */
export function createApp({ db, code, origins, modules, about = {}, clock = Date.now, log = () => {} }) {
  const entry = new Entry({ code, origins, clock });
  const routes = Object.assign({}, ...modules.map((module) => module({ db, clock, entry })));

  async function answer(req) {
    const url = new URL(req.url, 'http://x'), route = `${req.method} ${url.pathname}`;
    if (route === 'GET /salud') { db.prepare('SELECT 1').get(); return { ok: true, ...about }; }
    if (!Object.hasOwn(routes, route)) throw new Stop(404);
    return routes[route]({ url, key: /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1], from: Entry.from(req), body: () => readJson(req) });
  }

  const server = createServer({ requestTimeout: 30000, headersTimeout: 10000 }, async (req, res) => {
    const { origin } = req.headers, allowed = entry.allows(origin);
    const reply = (status, body) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin',
        ...(allowed && { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, PUT, POST', 'Access-Control-Max-Age': '86400' }),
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
  return { server, entry };
}
