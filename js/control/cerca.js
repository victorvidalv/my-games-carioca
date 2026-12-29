// A qué se llega desde un lugar de la pantalla al apretar la cruceta. Sólo cuentas con rectángulos { left, top, right, bottom }.
const mid = (b, a, z) => (b[a] + b[z]) / 2;
const SIDE = { left: ['right', 'left', -1], right: ['left', 'right', 1], up: ['bottom', 'top', -1], down: ['top', 'bottom', 1] };

/** El índice del más cercano hacia ese lado, o -1. Primero lo que está al frente; lo que queda corrido cuesta más. */
export function nearest(from, boxes, way) {
  const [near, far, sign] = SIDE[way], flat = way === 'left' || way === 'right';
  const [a, z] = flat ? ['top', 'bottom'] : ['left', 'right'], half = Math.min(24, Math.abs(from[far] - from[near]) / 2);
  let best = -1, least = Infinity;
  boxes.forEach((b, i) => {
    const ahead = (b[near] - from[far]) * sign;
    if (ahead < -half || (mid(b, near, far) - mid(from, near, far)) * sign <= 2) return;
    const aside = Math.max(0, b[a] - from[z], from[a] - b[z]);
    const cost = Math.max(0, ahead) + aside * 2.5 + Math.abs(mid(b, a, z) - mid(from, a, z)) * .2;
    if (cost < least) { least = cost; best = i; }
  });
  return best;
}

/** En una fila: el que queda más derecho de donde se viene. */
export const inLine = (from, boxes) => boxes.reduce((best, b, i) => (Math.abs(mid(b, 'left', 'right') - mid(from, 'left', 'right')) < Math.abs(mid(boxes[best], 'left', 'right') - mid(from, 'left', 'right')) ? i : best), 0);

/** Cartas montadas en columnas: hacia los lados, la columna de al lado y ahí la más pareja; hacia arriba y abajo, la que sigue en la columna y, si no hay, lo más cercano. */
export function inColumns(from, boxes, way) {
  const x = mid(from, 'left', 'right'), y = from.top, wide = from.right - from.left, all = boxes.map((b, i) => ({ i, dx: mid(b, 'left', 'right') - x, dy: b.top - y }));
  const pick = (list, cost) => list.reduce((best, b) => (!best || cost(b) < cost(best) ? b : best), null)?.i ?? -1;
  if (way === 'left' || way === 'right') {
    const side = all.filter((b) => (way === 'left' ? -b.dx : b.dx) > wide * .45), least = Math.min(...side.map((b) => Math.abs(b.dx)));
    return pick(side.filter((b) => Math.abs(b.dx) < least + wide * .5), (b) => Math.abs(b.dy));
  }
  const ahead = all.filter((b) => (way === 'up' ? -b.dy : b.dy) > 2), same = ahead.filter((b) => Math.abs(b.dx) < wide * .45);
  return pick(same.length ? same : ahead, (b) => Math.abs(b.dy) + Math.abs(b.dx) * .8);
}
