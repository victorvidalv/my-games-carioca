// La conexión con la sala: vuelve sola si se corta, y cuando se cierra no queda ningún intento dando vueltas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FINAL, Link } from '../js/modes/online/link.js';

/** Un enlace con conexiones de mentira y el reloj de la prueba. */
function make(t, react = () => {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const sockets = [], states = [], heard = [];
  class Socket {
    readyState = 0; sent = [];
    constructor(url) { this.url = url; sockets.push(this); }
    send(x) { this.sent.push(JSON.parse(x).t); }
    close() { this.readyState = 3; }
    open() { this.readyState = 1; this.onopen(); }
    hear(m) { this.onmessage?.({ data: JSON.stringify(m) }); }
    drop() { this.readyState = 3; this.onclose?.(); }
  }
  const link = new Link({ url: 'http://sala', Socket, hello: () => ({}), on: { state: (s, why) => { states.push(why ? `${s} ${why}` : s); react(link, s); }, message: (m) => heard.push(m.t) } });
  return { link, sockets, states, heard, pass: (ms) => t.mock.timers.tick(ms) };
}

test('se presenta, y si se corta vuelve sola', (t) => {
  const { link, sockets, states, pass } = make(t);
  link.open();
  sockets[0].open();
  assert.deepEqual(sockets[0].sent, ['hello']);
  sockets[0].hear({ t: 'welcome' });
  sockets[0].drop();
  assert.equal(link.send({ t: 'act' }), false);
  pass(1000);
  assert.equal(sockets.length, 2);
  sockets[1].open(); sockets[1].hear({ t: 'welcome' });
  assert.deepEqual(states, ['opening', 'open', 'lost', 'open']);
});

test('una conexión que dejó de contestar se da por cortada', (t) => {
  const { link, sockets, pass } = make(t);
  link.open(); sockets[0].open(); sockets[0].hear({ t: 'welcome' });
  pass(8000);
  assert.deepEqual(sockets[0].sent, ['hello', 'ping']);
  pass(5000); pass(1000);
  assert.equal(sockets.length, 2);
});

test('si al no poder entrar se vuelve al inicio, no queda un intento pendiente que abra la mesa por su cuenta', (t) => {
  const { link, sockets, states, pass } = make(t, (l, state) => { if (state === 'lost') l.close(); });
  link.open();
  sockets[0].drop();
  pass(60000);
  assert.equal(sockets.length, 1);
  assert.equal(link.state, 'closed');
  // La persona insiste: es un intento nuevo y, si entra, de ahí en adelante vuelve sola como cualquiera.
  link.open();
  assert.deepEqual(states, ['opening', 'lost', 'opening']);
  assert.ok(link.wanted);
  sockets[1].open(); sockets[1].hear({ t: 'welcome' });
  assert.equal(link.state, 'open');
});

test('con un motivo definitivo no insiste', (t) => {
  for (const why of FINAL) {
    const { link, sockets, states, pass } = make(t);
    link.open(); sockets[0].open(); sockets[0].hear({ t: 'bye', why }); sockets[0].drop();
    pass(60000);
    assert.equal(sockets.length, 1);
    assert.equal(states.at(-1), `closed ${why}`);
    t.mock.timers.reset();
  }
});
