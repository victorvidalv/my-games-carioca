// Los cuatro mazos especiales. Números, pintas, ases y colores son los del clásico; cada uno tiene sus propias figuras y su reverso.
// Las figuras (J, Q, K y comodín) ya vienen puestas en su carta en img/decks/<mazo>: las arma tools/mazos.js con el dibujo de deck.js.
const turn = (n, art) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n} 125 175)">${art}</g>`).join('');

// Reverso: trama, forma del sello y lo que lleva adentro, repetido en redondo. La tinta es la misma del clásico, según el modo y el nivel.
const BACKS = {
  caballeros: { // cota de malla y cruz
    tile: [20, '<g fill="none" stroke-width="1.500"><circle cx="10" cy="10" r="8"/><circle r="8"/><circle cx="20" r="8"/><circle cy="20" r="8"/><circle cx="20" cy="20" r="8"/></g>'],
    seat: '<path d="M67 118h116v58c0 34-28 54-58 68-30-14-58-34-58-68Z"/>', turns: 4, seal: '<path d="M118 175v-24l-8-13h30l-8 13v24Z"/>',
  },
  nordicos: { // trenza y rueda
    tile: [24, '<path d="M0 6L12 18 24 6M0 18L12 30 24 18M0-6L12 6 24-6" fill="none" stroke-width="2"/>'],
    seat: '<circle cx="125" cy="175" r="62"/>', turns: 8, seal: '<path d="M122.500 175v-30h5v30Z"/><path d="M125 126l8 11-8 11-8-11Z"/>',
  },
  samurai: { // olas y crisantemo
    tile: [28, [[0, 28], [28, 28], [14, 21], [0, 14], [28, 14], [14, 7], [0, 0], [28, 0]].map(([x, y]) => `<g fill="none" stroke-width="1.300"><path d="M${x - 14} ${y}a14 14 0 0 1 28 0"/><path d="M${x - 8} ${y}a8 8 0 0 1 16 0"/></g>`).slice(0, 5).join('')],
    seat: '<circle cx="125" cy="175" r="62"/>', turns: 16, seal: '<path d="M125 168c-9-12-10-30 0-44 10 14 9 32 0 44Z"/>',
  },
  faraones: { // pirámides y sol
    tile: [26, '<path d="M0 26L13 4 26 26Z" fill="none" stroke-width="1.500"/><path d="M8 26l5-9 5 9Z"/>'],
    seat: '<path d="M125 100L200 175 125 250 50 175Z"/>', turns: 12, seal: '<path d="M125 128l6 30h-12Z"/>',
  },
};
export const SPECIAL = Object.keys(BACKS);

export function styledBack(id, c) {
  const w = '#fffaf0', { tile: [size, art], seat, turns, seal } = BACKS[id];
  return `<defs><pattern id="p" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="translate(${125 % size} ${175 % size})"><g fill="${w}" stroke="${w}" stroke-width="0">${art}</g></pattern></defs>
    <rect x="14" y="14" width="222" height="322" rx="9" fill="${c}"/>
    <rect x="21" y="21" width="208" height="308" rx="5" fill="none" stroke="${w}" stroke-width="1.6"/>
    <rect x="29" y="29" width="192" height="292" rx="3" fill="url(#p)" stroke="${w}" stroke-width="4"/>
    <g fill="${c}" stroke="${w}" stroke-width="4">${seat}</g><g fill="none" stroke="${w}" stroke-width="1.600" transform="translate(125 175) scale(.87) translate(-125 -175)">${seat}</g>
    <g fill="${w}">${turn(turns, seal)}</g><circle cx="125" cy="175" r="9" fill="${c}" stroke="${w}" stroke-width="2.500"/>`;
}
