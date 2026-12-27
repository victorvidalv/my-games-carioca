// Pone las figuras de los mazos especiales en su carta: img/decks/<mazo>/<carta>.webp.
//   node tools/mazos.js <carpeta de ilustraciones> [mazo…]
// La carpeta trae <mazo>/{K,Q,J}{0..3}.png (bustos con corte recto abajo; palo 0..3) y joker.png, con fondo transparente. Necesita Playwright con Chromium.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cardKey } from '../js/engine/cards.js';
import { SPECIAL } from '../js/ui/deck-styles.js';
import { drawCard, FIGURES } from '../js/ui/deck.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const [dir, ...only] = process.argv.slice(2);
/** Ilustración centrada en x y con su borde de abajo en y, lo más grande que quepa en el ancho y el alto pedidos. */
function put(file, x, y, wide, tall) {
  const data = readFileSync(file), ratio = data.readUInt32BE(20) / data.readUInt32BE(16), w = Math.min(wide, tall / ratio), h = w * ratio;
  return `<image href="data:image/png;base64,${data.toString('base64')}" x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}"/>`;
}
const figureOf = (id, { joker, rank, suit }) => (joker ? put(`${dir}/${id}/joker.png`, 127, 278, 164, 230) : put(`${dir}/${id}/${'JQK'[rank - 11]}${suit}.png`, 126, 175, 142, 144));

const browser = await chromium.launch(), page = await browser.newPage();
for (const id of only.length ? only : SPECIAL) {
  mkdirSync(`img/decks/${id}`, { recursive: true });
  let total = 0;
  for (const card of FIGURES) {
    const out = await page.evaluate(async (svg) => {
      const img = new Image();
      img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      await img.decode();
      const draw = (from, w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, w, h); return c; };
      return draw(draw(img, 900, 1260), 450, 630).toDataURL('image/webp', .8).split(',')[1];
    }, drawCard(card, figureOf(id, card)));
    const data = Buffer.from(out, 'base64');
    total += data.length;
    writeFileSync(`img/decks/${id}/${cardKey(card)}.webp`, data);
  }
  console.log(id, FIGURES.length, 'cartas', Math.round(total / 1024), 'KB');
}
await browser.close();
