// El juego servido desde este mismo computador y un navegador para abrirlo: lo que comparten las pruebas de pantalla (inicio, cartas, jugar y sala).
// Necesitan Playwright (NODE_PATH=$(npm root -g)). No son parte de `npm test`.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, normalize } from 'node:path';

export const { chromium } = createRequire(import.meta.url)('playwright');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };

/** { url, port, close }. headers: lo que se agrega a cada respuesta. */
export async function openSite(headers = {}) {
  const site = createServer((req, res) => {
    const path = normalize(req.url.split('?')[0]).replace(/^\/$/, '/index.html');
    try { const body = readFileSync(`.${path}`); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'text/plain', ...headers }); res.end(body); } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((ok) => site.listen(0, '127.0.0.1', ok));
  const { port } = site.address();
  return { url: `http://localhost:${port}`, port, close: () => site.close() };
}
