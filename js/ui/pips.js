// Pintas y su lugar en la carta: lo que comparten todos los mazos. La carta mide 250×350.
// Pintas en una caja de 100×100
export const SUIT = [
  '<path d="M50 3C76 33 96 46 96 65c0 13-10 20-20 20-9 0-17-5-21-13 1 12 5 19 13 25H32c8-6 12-13 13-25-4 8-12 13-21 13C14 85 4 78 4 65 4 46 24 33 50 3Z"/>',
  '<path d="M50 95C20 63 4 47 4 28 4 13 15 5 27 5c11 0 19 7 23 17C54 12 62 5 73 5c12 0 23 8 23 23 0 19-16 35-46 67Z"/>',
  '<path d="M50 4a22 22 0 0 1 18 35 22 22 0 1 1-13 32c1 12 5 20 13 26H32c8-6 12-14 13-26a22 22 0 1 1-13-32A22 22 0 0 1 50 4Z"/>',
  '<path d="M50 2c10 18 22 34 37 48-15 14-27 30-37 48C40 80 28 64 13 50 28 36 40 20 50 2Z"/>',
];

const L = 82, C = 125, R = 168;
const both = (...ys) => ys.flatMap((y) => [[L, y], [R, y]]);
/** Dónde va cada pinta: [x, y], con y de 0 (arriba) a 1 (abajo). */
export const PIPS = {
  2: [[C, 0], [C, 1]],
  3: [[C, 0], [C, .5], [C, 1]],
  4: both(0, 1),
  5: [...both(0, 1), [C, .5]],
  6: both(0, .5, 1),
  7: [...both(0, .5, 1), [C, .25]],
  8: [...both(0, .5, 1), [C, .25], [C, .75]],
  9: [...both(0, 1 / 3, 2 / 3, 1), [C, .5]],
  10: [...both(0, 1 / 3, 2 / 3, 1), [C, 1 / 6], [C, 5 / 6]],
};

/** Repite media carta girada. */
export const twoWay = (half) => `${half}<g transform="rotate(180 125 175)">${half}</g>`;
