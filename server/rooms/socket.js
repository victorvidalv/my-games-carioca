// La sala por WebSocket, en /rooms: quién habla, qué pide y nada más. Las reglas están en hall.js y room.js; quién entra, en ../entry.js.
// El código viaja en el primer mensaje, nunca en la dirección, para que no quede en los registros.
import { WebSocketServer } from 'ws';
import { Entry } from '../entry.js';
import { VERSION, isId } from '../../js/modes/online/protocol.js';

export const PATH = '/rooms';
const HELLO_MS = 8000, BEAT_MS = 8000; // cuánto se espera el saludo, y cada cuánto se comprueba que sigue ahí
const FLOOD = { every: 1000, most: 25 }, MAX_BYTES = 4096;
export const MAX_WAITING = 20; // conexiones sin saludar. Con más se corta la más antigua: quien juega saluda al tiro y no alcanza a quedar afuera

const WHY = { 401: 'code', 429: 'tries', 503: 'closed' }; // lo que contesta entry, dicho al juego

/** entry: el código de sala y sus límites. open(send) → la sala (hall.js). Devuelve { hall, close }. */
export function attachSocket({ server, entry, open }) {
  const live = new Map(); // equipo → su conexión; una sola, la última
  const waiting = new Set(); // las que todavía no saludan
  const post = (ws, message) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message)); };
  const hall = open((id, message) => { const ws = live.get(id); if (ws) post(ws, message); });
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_BYTES, perMessageDeflate: { threshold: 512 } });
  const bye = (ws, why) => { post(ws, { t: 'bye', why }); ws.close(4000, why); };

  const upgrade = (req, socket, head) => {
    const refuse = (status) => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
    socket.on('error', () => {}); // se fue antes de que le contestaran
    if (req.url.split('?')[0] !== PATH) return refuse('404 Not Found');
    if (!entry.allows(req.headers.origin)) return refuse('403 Forbidden');
    if (waiting.size >= MAX_WAITING) waiting.values().next().value.terminate();
    wss.handleUpgrade(req, socket, head, (ws) => connect(ws, Entry.from(req)));
  };

  function connect(ws, where) {
    let id = null, count = 0, since = 0;
    const late = setTimeout(() => ws.terminate(), HELLO_MS);
    waiting.add(ws);
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {}); // siempre viene un 'close' después
    ws.on('close', () => {
      clearTimeout(late);
      waiting.delete(ws);
      if (id && live.get(id) === ws) { live.delete(id); hall.of(id)?.away(id); }
    });
    ws.on('message', (raw, binary) => {
      ws.alive = true;
      const now = Date.now();
      if (now - since > FLOOD.every) { since = now; count = 0; }
      if (++count > FLOOD.most || binary) return ws.terminate();
      let m;
      try { m = JSON.parse(raw); } catch { return ws.terminate(); }
      if (typeof m?.t !== 'string' || ws.readyState !== ws.OPEN) return;
      if (id) { if (live.get(id) === ws) attend(id, ws, m); return; }
      if (m.t !== 'hello') return ws.terminate();
      if (m.v !== VERSION) return bye(ws, m.v > VERSION ? 'stale' : 'old');
      // Quien ya tiene puesto vuelve con su secreto, sin gastar intentos: aunque alguien los agote probando, la partida sigue.
      const no = !isId(m.id) ? 'code' : hall.of(m.id) ? null : WHY[entry.open(m.code, where).stop];
      if (no) return bye(ws, no);
      clearTimeout(late);
      waiting.delete(ws);
      id = m.id;
      const before = live.get(id);
      live.set(id, ws);
      if (before) bye(before, 'moved');
      attend(id, ws, m);
    });
  }

  /** Si algo falla se corta: al volver a entrar le llega todo como está. */
  function attend(id, ws, m) {
    try { hear(id, ws, m); } catch (e) { console.error('Falló un mensaje', m.t, e); ws.terminate(); }
  }

  function hear(id, ws, m) {
    const no = (text, extra) => { if (text) post(ws, { t: 'no', text, ...extra }); }, room = hall.of(id);
    if (m.t === 'ping') return post(ws, { t: 'pong' });
    if (m.t === 'hello') {
      const res = hall.enter(id, m.who, m.fresh === true, Array.isArray(m.can) ? m.can : []);
      if (res.no) return no(res.no, { why: 'join', paused: !!res.paused });
      post(ws, { t: 'welcome' });
      return res.room.enter(id);
    }
    if (!room) return post(ws, { t: 'room', room: null });
    switch (m.t) {
      case 'leave': return hall.leave(id);
      case 'setup': return no(room.setup(id, m));
      case 'start': return no(room.start(id));
      case 'act': return no(room.act(id, m.action, Number.isSafeInteger(m.n) ? m.n : null), { why: 'act' });
      case 'sort': return room.sort(id, m);
      case 'answer': return room.answer(id, m.n, m.yes);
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
  return { hall, close() { clearInterval(beat); server.off('upgrade', upgrade); hall.close(); live.clear(); for (const ws of wss.clients) ws.terminate(); } };
}
