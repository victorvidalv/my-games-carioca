// Los mazos especiales, en el orden en que se abren. Números, pintas, ases y colores son los del clásico; cada uno tiene sus propias figuras y su reverso.
// Las figuras (J, Q, K y comodín) ya vienen puestas en su carta en img/decks/<mazo>: las arma tools/mazos.js con el dibujo de deck.js.
const turn = (n, art) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n} 125 175)">${art}</g>`).join('');

// Reverso: trama, forma del sello y lo que lleva adentro, repetido en redondo. La tinta es la misma del clásico, según el modo y el nivel.
const BACKS = {
  caballeros: { // cota de malla y cruz
    tile: [20, '<g fill="none" stroke-width="1.500"><circle cx="10" cy="10" r="8"/><circle r="8"/><circle cx="20" r="8"/><circle cy="20" r="8"/><circle cx="20" cy="20" r="8"/></g>'],
    seat: '<path d="M67 118h116v58c0 34-28 54-58 68-30-14-58-34-58-68Z"/>', turns: 4, seal: '<path d="M118 175v-24l-8-13h30l-8 13v24Z"/>',
  },
  griegos: { // greca y laurel
    tile: [26, '<path d="M0 24H24V3H5v14h12v-7h-6M0 24h26" fill="none" stroke-width="2"/>'],
    seat: '<path d="M99 113h52l36 36v52l-36 36H99l-36-36v-52Z"/>', turns: 10, seal: '<path d="M121 146c-7-5-8-12-4-19 6 5 8 12 4 19Z"/><path d="M125 153c0-7 4-11 11-13 0 7-4 11-11 13Z"/>',
  },
  nordicos: { // trenza y rueda
    tile: [24, '<path d="M0 6L12 18 24 6M0 18L12 30 24 18M0-6L12 6 24-6" fill="none" stroke-width="2"/>'],
    seat: '<circle cx="125" cy="175" r="62"/>', turns: 8, seal: '<path d="M122.500 175v-30h5v30Z"/><path d="M125 126l8 11-8 11-8-11Z"/>',
  },
  piratas: { // red de pesca y rosa de los vientos
    tile: [22, '<path d="M0 0L22 22M22 0L0 22" fill="none" stroke-width="1.300"/><circle cx="11" cy="11" r="2.600"/><circle r="2.600"/><circle cx="22" r="2.600"/><circle cy="22" r="2.600"/><circle cx="22" cy="22" r="2.600"/>'],
    seat: '<circle cx="125" cy="175" r="62"/>', turns: 4, seal: '<path d="M125 121l11 43-11 11-11-11Z"/><path d="M125 137l6 24h-12Z" transform="rotate(45 125 175)"/>',
  },
  samurai: { // olas y crisantemo
    tile: [28, [[0, 28], [28, 28], [14, 21], [0, 14], [28, 14], [14, 7], [0, 0], [28, 0]].map(([x, y]) => `<g fill="none" stroke-width="1.300"><path d="M${x - 14} ${y}a14 14 0 0 1 28 0"/><path d="M${x - 8} ${y}a8 8 0 0 1 16 0"/></g>`).slice(0, 5).join('')],
    seat: '<circle cx="125" cy="175" r="62"/>', turns: 16, seal: '<path d="M125 168c-9-12-10-30 0-44 10 14 9 32 0 44Z"/>',
  },
  sultanes: { // celosía de estrellas y estrella de ocho puntas
    tile: [28, '<g fill="none" stroke-width="1.400"><path d="M14 3l3.200 7.800L25 14l-7.800 3.200L14 25l-3.200-7.800L3 14l7.800-3.200Z"/><path d="M14 0v3M14 25v3M0 14h3M25 14h3M0 6L6 0M22 0l6 6M0 22l6 6M28 22l-6 6"/></g>'],
    seat: '<path d="M125 105l20.500 20.500h29v29L195 175l-20.500 20.500v29h-29L125 245l-20.500-20.500h-29v-29L55 175l20.500-20.500v-29h29Z"/>', turns: 8, seal: '<path d="M125 166c-10-10-9-22 0-34 9 12 10 24 0 34Z"/>',
  },
  mayas: { // greca escalonada y sol
    tile: [28, '<path d="M0 26h4v-5h4v-5h4v-5h4v5h4v5h4v5h4M0 14h4V9h4V4h4v-5h4v5h4v5h4v5h4M12 27h4v-5h-4Z" fill="none" stroke-width="1.800"/>'],
    seat: '<path d="M101 113h48v14h14v14h14v14h10v40h-10v14h-14v14h-14v14h-48v-14H87v-14H73v-14H63v-40h10v-14h14v-14h14Z"/>', turns: 4, seal: '<path d="M111 160v-10h6v-10h5v-9h6v9h5v10h6v10Z"/><path d="M125 141l5 18h-10Z" transform="rotate(45 125 175)"/>',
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
