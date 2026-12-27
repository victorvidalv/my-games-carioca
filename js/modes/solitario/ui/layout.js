// Dónde va cada cosa en la mesa según el espacio que haya. Sólo números: no toca la pantalla.
import { COLUMNS, SUITS } from '../rules.js';

const TALL = 1.4; // alto de una carta por cada ancho
const DOWN = .13, UP = .29, THIN = .045, TALLER = 1.35; // cuánto asoma cada carta de una columna, en altos: tapada, a la vista, y tapada cuando hay que apretar. Con la pantalla de pie sobra alto: asoman más
const FAN = .3; // cuánto asoma cada carta del pozo, en anchos

/**
 * Las medidas para una mesa de W por H: { cw, ch, rails, stock, waste, homes, cols, floor }, todo en px desde la esquina.
 * Con poco alto (el teléfono acostado) el mazo y las casas van a los lados y las columnas ocupan todo el alto; si no, como siempre, arriba.
 */
export function layoutFor(W, H) {
  const rails = H < 420 && W / H > 1.7;
  if (rails) {
    const cw = Math.min(W / 10.95, H / (TALL * 2.95), 150), ch = cw * TALL, gap = Math.min((W - 10 * cw) / 9.8, cw * .16), left = (W - 10 * cw - 9.8 * gap) / 2;
    const at = (i) => left + (i ? cw + gap * 1.4 : 0) + (i > 1 ? (i - 1) * (cw + gap) : 0), right = at(COLUMNS) + cw + gap * 1.4;
    return {
      cw, ch, rails, stock: { x: left, y: 0 }, waste: { x: left, y: ch + gap, dx: 0, dy: ch * FAN * .8 },
      homes: Array.from({ length: SUITS }, (_, i) => ({ x: right + (i % 2) * (cw + gap), y: Math.floor(i / 2) * (ch + gap) })),
      cols: Array.from({ length: COLUMNS }, (_, i) => ({ x: at(i + 1), y: 0 })), floor: H,
    };
  }
  const cw = Math.min(W / (COLUMNS + (W < 560 ? .55 : H > W ? .8 : 1.1)), H / (TALL * (W > H ? 3.9 : 4.4)), 150), ch = cw * TALL, gap = Math.min((W - COLUMNS * cw) / (COLUMNS - 1), cw * .34), left = (W - COLUMNS * cw - (COLUMNS - 1) * gap) / 2;
  const at = (i) => left + i * (cw + gap), top = ch + Math.max(12, ch * .17);
  return {
    cw, ch, rails, stock: { x: at(0), y: 0 }, waste: { x: at(1), y: 0, dx: cw * FAN, dy: 0 },
    homes: Array.from({ length: SUITS }, (_, i) => ({ x: at(3 + i), y: 0 })),
    cols: Array.from({ length: COLUMNS }, (_, i) => ({ x: at(i), y: top })), floor: H, loose: H > W ? TALLER : 1,
  };
}

/** A qué altura va cada carta de una columna con tantas tapadas y tantas a la vista. Si no caben, se juntan: primero las tapadas, después las otras. */
export function fanOf({ ch, floor, loose = 1 }, y, down, up) {
  const room = floor - y - ch, n = Math.max(0, up - 1), fits = (a, b) => down * a + n * b <= room;
  let d = DOWN * ch * loose, u = UP * ch * loose;
  if (!fits(d, u)) d = down ? Math.max(THIN * ch, Math.min(d, (room - n * u) / down)) : d;
  if (!fits(d, u)) u = Math.min(u, Math.max(0, room - down * d) / n);
  return Array.from({ length: down + up }, (_, i) => y + Math.min(i, down) * d + Math.max(0, i - down) * u);
}
