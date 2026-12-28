// La hora: todo el juego la pregunta de una sola manera, y moverla es cosa de la copia de prueba (tools/prueba/reloj.js). En el juego publicado no existe forma de hacerlo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const game = [...readdirSync('js', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`), 'index.html', 'sw.js'], text = Object.fromEntries(game.map((f) => [f, readFileSync(f, 'utf8')]));

test('nadie en el juego cambia el reloj ni sabe de la copia de prueba', () => {
  for (const [f, code] of Object.entries(text)) {
    assert.ok(!/\bDate\s*=[^=>]|extends\s+(Real)?Date\b|Date\.now\s*=[^=]|defineProperty\([^)]*Date|\['Date'\]/.test(code), `${f} cambia Date`);
    assert.ok(!/prueba\.(reloj|entrar)|\bPRUEBA\b|tools\/prueba|id="(reloj|puerta)"/.test(code), `${f} conoce la copia de prueba`);
  }
});

test('la hora se pregunta siempre con Date: así la visita, la llamada, las cartas y el solitario del día cambian juntos', () => {
  for (const [f, code] of Object.entries(text)) assert.ok(!/\bTemporal\.|timeOrigin|getServerTime|headers\.get\('date'\)/i.test(code), f);
});
