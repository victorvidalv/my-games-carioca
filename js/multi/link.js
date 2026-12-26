// La conexión con el servidor de salas: saluda, se mantiene viva y vuelve sola si se corta. No sabe de cartas ni de pantalla.
import { VERSION } from './protocol.js';

const AGAIN = [400, 1000, 2000, 4000, 8000]; // cuánto espera antes de volver a intentar, en ms
const BEAT = 8000, DEAF = 5000; // cada cuánto pregunta si siguen ahí, y cuánto espera la respuesta
/** Con esto no sirve insistir: hay que hacer algo antes. */
export const FINAL = new Set(['code', 'old', 'stale', 'moved']);

export class Link {
  /**
   * link(): { url, key } de este equipo, o null si no tiene. who(): { name, avatar }.
   * on.state(estado, motivo): 'opening', 'open' (ya saludó), 'lost' (se cortó y está volviendo) o 'closed' (no va a volver; motivo, el de bye). on.message(m): lo demás que llega.
   */
  constructor({ link, who, on, Socket = globalThis.WebSocket }) {
    Object.assign(this, { link, who, on, Socket });
    this.state = 'closed';
    this.cuts = 0;
  }

  open() {
    this.wanted = true;
    this.#dial();
  }

  #set(state, why = null) { if (this.state === state && !why) return; this.state = state; this.on.state(state, why); }

  #dial() {
    clearTimeout(this.retry);
    this.#hangUp();
    const to = this.link();
    if (!to) return this.#set('closed', 'none');
    this.#set(this.cuts ? 'lost' : 'opening');
    let ws;
    try { ws = new this.Socket(`${to.url.replace(/^http/, 'ws').replace(/\/+$/, '')}/rooms`); } catch { return this.#later(); }
    this.ws = ws;
    this.#expect();
    ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', v: VERSION, code: to.key, who: this.who() }));
    ws.onmessage = ({ data }) => {
      if (this.ws !== ws) return;
      clearTimeout(this.deaf); this.deaf = null;
      const m = JSON.parse(data);
      if (m.t === 'pong') return;
      if (m.t === 'bye') { this.why = m.why; return; }
      if (m.t === 'welcome') {
        this.cuts = 0;
        this.beat = setInterval(() => this.#ask(), BEAT);
        this.#set('open');
      }
      this.on.message(m);
    };
    ws.onclose = () => { if (this.ws === ws) this.#cut(); };
  }

  #cut() {
    const { why } = this;
    this.why = null;
    this.#hangUp();
    if (!this.wanted) return;
    if (FINAL.has(why)) { this.wanted = false; return this.#set('closed', why); }
    if (why === 'tries') this.cuts = AGAIN.length; // muy seguido: con calma
    this.#later();
  }
  #later() { this.#set('lost'); this.retry = setTimeout(() => this.#dial(), AGAIN[Math.min(this.cuts++, AGAIN.length - 1)]); }

  /** Si no contestan pronto, la conexión está muerta aunque parezca abierta: pasa al volver de un bloqueo o al cambiar de red. */
  #expect() { clearTimeout(this.deaf); this.deaf = setTimeout(() => this.#cut(), DEAF); }
  #ask() { if (this.send({ t: 'ping' }) && !this.deaf) this.#expect(); }

  #hangUp() {
    clearTimeout(this.deaf); this.deaf = null;
    clearInterval(this.beat);
    const { ws } = this;
    this.ws = null;
    if (ws) { ws.onmessage = ws.onclose = null; ws.onopen = () => ws.close(); if (ws.readyState === 1) ws.close(); }
  }

  /** Volvió a la app o a tener red: comprueba, o intenta de nuevo sin esperar el turno. */
  check() {
    if (!this.wanted) return;
    if (this.state === 'open') this.#ask();
    else { this.cuts = Math.min(this.cuts, 1); this.#dial(); }
  }

  /** ¿Salió? Sin conexión no se guarda nada para después: quien la pidió decide. */
  send(message) {
    if (this.state !== 'open' || this.ws?.readyState !== 1) return false;
    this.ws.send(JSON.stringify(message));
    return true;
  }

  close() { this.wanted = false; clearTimeout(this.retry); this.#hangUp(); this.state = 'closed'; }
}
