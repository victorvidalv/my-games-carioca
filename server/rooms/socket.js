// Las salas por WebSocket, en /rooms: quién habla, qué pide y nada más. Las reglas están en rooms.js y room.js.
// El código personal viaja en el primer mensaje, nunca en la dirección, para que no quede en los registros.
import { WebSocketServer } from 'ws';
import { VERSION, cleanWho } from '../../js/multi/protocol.js';
import { Rooms } from './rooms.js';

export const PATH = '/rooms';
const HELLO_MS = 8000, BEAT_MS = 8000; // cuánto se espera el saludo, y cada cuánto se comprueba que sigue ahí
const FLOOD = { every: 1000, most: 25 }, MAX_BYTES = 4096, MAX_OPEN = 60;
const realClock = { now: () => Date.now(), after: (ms, fn) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); } };

/**
 * server: el http ya andando. open(code, from) → { id, name } o { stop: 401 | 429 }. allows(origin): ¿puede llamar esa página? from(req): de dónde llama.
 * Devuelve { rooms, close }.
 */
export function attachRooms({ server, open, allows, from, store, clock = realClock, ...rest }) {
  const live = new Map(); // persona → su conexión; una sola, la última
  const post = (ws, message) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message)); };
  const rooms = new Rooms({ clock, store, send: (id, message) => { const ws = live.get(id); if (ws) post(ws, message); }, ...rest });
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_BYTES, perMessageDeflate: { threshold: 512 } });
  const bye = (ws, why) => { post(ws, { t: 'bye', why }); ws.close(4000, why); };

  const upgrade = (req, socket, head) => {
    if (new URL(req.url, 'http://x').pathname !== PATH) return;
    if (!allows(req.headers.origin) || wss.clients.size >= MAX_OPEN) { socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; }
    wss.handleUpgrade(req, socket, head, (ws) => connect(ws, from(req)));
  };

  function connect(ws, where) {
    let id = null, count = 0, since = 0;
    const late = setTimeout(() => ws.terminate(), HELLO_MS);
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {}); // siempre viene un 'close' después
    ws.on('close', () => {
      clearTimeout(late);
      if (id && live.get(id) === ws) { live.delete(id); rooms.of(id)?.away(id); }
    });
    ws.on('message', async (raw, binary) => {
      ws.alive = true;
      const now = Date.now();
      if (now - since > FLOOD.every) { since = now; count = 0; }
      if (++count > FLOOD.most || binary) return ws.terminate();
      let m;
      try { m = JSON.parse(raw); } catch { return ws.terminate(); }
      if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
      if (id) {
        if (live.get(id) !== ws) return;
        if (m.t === 'ping') return post(ws, { t: 'pong' });
        try { return hear(id, ws, m); } catch (e) { console.error('Falló un mensaje', m.t, e); return ws.terminate(); } // al volver a entrar le llega todo como está
      }
      if (m.t !== 'hello' || ws.greeted) return;
      ws.greeted = true;
      if (m.v !== VERSION) return bye(ws, m.v > VERSION ? 'stale' : 'old');
      const who = await open(typeof m.code === 'string' ? m.code : '', where);
      if (ws.readyState !== ws.OPEN) return;
      if (!who?.id) return bye(ws, who?.stop === 429 ? 'tries' : 'code');
      clearTimeout(late);
      id = String(who.id);
      const before = live.get(id);
      live.set(id, ws);
      if (before) bye(before, 'moved');
      ws.who = cleanWho(m.who);
      const room = rooms.of(id);
      post(ws, { t: 'welcome', room: room?.data.number ?? null });
      if (room) { room.join(id, ws.who); room.enter(id); }
    });
  }

  function hear(id, ws, m) {
    const no = (text, extra) => { if (text) post(ws, { t: 'no', text, ...extra }); }, room = rooms.of(id);
    if (m.t === 'create' || m.t === 'join') {
      if (m.who) ws.who = cleanWho(m.who);
      const res = m.t === 'create' ? rooms.create(id, ws.who) : rooms.join(id, m.number, ws.who);
      return res.no ? no(res.no, { why: 'join' }) : res.room.enter(id);
    }
    if (!room) return post(ws, { t: 'room', room: null });
    switch (m.t) {
      case 'leave': rooms.leave(id); return post(ws, { t: 'room', room: null });
      case 'setup': return no(room.setup(id, m));
      case 'start': return no(room.start(id));
      case 'act': return no(room.act(id, m.action, Number.isSafeInteger(m.n) ? m.n : null), { why: 'act' });
      case 'ready': return room.nextRound(id);
      case 'again': return room.again(id);
      case 'here': return room.here(id);
      case 'away': return room.away(id);
      default: // de una versión que éste no conoce: se ignora
    }
  }

  // Un iPad bloqueado o sin señal no se despide: si no contesta, se da por ausente.
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) ws.terminate(); else { ws.alive = false; ws.ping(); } } }, BEAT_MS);
  beat.unref?.();
  server.on('upgrade', upgrade);
  return { rooms, close() { clearInterval(beat); server.off('upgrade', upgrade); for (const ws of wss.clients) ws.terminate(); rooms.close(); } };
}
