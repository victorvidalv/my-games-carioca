// Figuras del naipe inglés: reyes, reinas, jotas y comodín. Dibujo original en SVG.
// Se dibuja media figura (y de 28 a 175) y deck.js la repite girada.
export const INK = { red: '#c3142d', black: '#16161a', gold: '#f2bf38', blue: '#1f4b99', skin: '#fce6cf', line: '#1a1a22' };
const { red, black, gold, blue, skin, line } = INK;

const mirror = (art) => `${art}<g transform="translate(250 0) scale(-1 1)">${art}</g>`;
const dots = (list, r, fill) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="1"/>`).join('');
const thin = (d, extra = '') => `<path d="${d}" fill="none" stroke-width="1.1" ${extra}/>`;

// Vestuario por palo: a = manto, b = mangas, hair = pelo, prop = lo que lleva en la mano
const DRESS = [
  { a: blue, b: black, hair: '#f7f1e3', K: 'sword', Q: 'sceptre', J: 'halberd' },
  { a: red, b: blue, hair: gold, K: 'raised', Q: 'rose', J: 'leaf' },
  { a: blue, b: red, hair: '#f7f1e3', K: 'orb', Q: 'rose', J: 'arrow' },
  { a: red, b: black, hair: gold, K: 'axe', Q: 'tulip', J: 'sword' },
];

/** Telas: flores sobre el manto y rombos en las mangas. */
const cloth = (a, b) => `<defs>
  <pattern id="f" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M0 0h15v15H0Z" fill="${a}"/>
    <g fill="${gold}"><circle cx="7.500" cy="4.700" r="2"/><circle cx="7.500" cy="10.300" r="2"/><circle cx="4.700" cy="7.500" r="2"/><circle cx="10.300" cy="7.500" r="2"/><circle r="1.300"/><circle cx="15" r="1.300"/><circle cy="15" r="1.300"/><circle cx="15" cy="15" r="1.300"/></g><circle cx="7.500" cy="7.500" r="1.300" fill="#fff"/></pattern>
  <pattern id="d" width="10" height="14" patternUnits="userSpaceOnUse"><path d="M0 0h10v14H0Z" fill="${b}"/><path d="M5 1.500L8.500 7 5 12.500 1.500 7Z" fill="${gold}"/><circle cx="5" cy="7" r="1.200" fill="${b}"/></pattern>
</defs>`;

const hand = (x, y) => `<g transform="translate(${x} ${y})">
  <path d="M-13 9q13 7 27 0l3 13h-33Z" fill="#fff"/>${thin('M-9 12l-1 9M-2 14v8M5 14l1 8M11 12l2 9')}
  <path d="M-11-6q1-5 7-5h12q5 1 4 6l1 11q-12 8-24 2Z" fill="${skin}"/>${thin('M-3-1h14M-3 3.500h14M-2 8h12M-4-10q-4 5 0 9')}</g>`;

const PROPS = {
  sword: () => `<path d="M178 44l6-12 6 12v76h-12Z" fill="#e9eef5"/>${thin('M184 40v78')}<path d="M166 120q18-7 36 0v7q-18-6-36 0Z" fill="${gold}"/><path d="M180 126h8v32h-8Z" fill="${blue}"/>${hand(184, 143)}`,
  raised: () => `<path d="M178 40l6-11 6 11v82h-12Z" fill="#e9eef5"/>${thin('M182 40v80M186 40v80')}<path d="M168 119h32l-3 9h-26Z" fill="${gold}"/>${dots([[184, 123.5]], 2.6, red)}<path d="M180 128h8v30h-8Z" fill="${red}"/>${hand(184, 144)}`,
  axe: () => `<path d="M181 36h6v124h-6Z" fill="${gold}"/><path d="M181 50c-9-2-14-8-16-15-3 17-2 31 2 44 3-8 8-12 14-13Z" fill="#e9eef5"/><path d="M187 50c5 0 8-3 10-6v26c-3-3-6-4-10-4Z" fill="#e9eef5"/>${thin('M170 45q-2 14 1 26')}${hand(184, 143)}`,
  orb: () => `<path d="M181 62h6v98h-6Z" fill="${gold}"/><circle cx="184" cy="58" r="13" fill="${blue}"/><path d="M171 56q13 5 26 0v5q-13 5-26 0Z" fill="${gold}"/><path d="M182 45v-6h-5v-4h5v-5h4v5h5v4h-5v6Z" fill="${gold}"/>${hand(184, 143)}`,
  sceptre: () => `<path d="M182 70h5v90h-5Z" fill="${gold}"/><path d="M184.500 40c9 9 13 14 13 22 0 6-7 9-13 9s-13-3-13-9c0-8 4-13 13-22Z" fill="${red}"/><path d="M175 71h19v6h-19Z" fill="${gold}"/>${thin('M184.500 44v26M178 54q-3 7 1 15M191 54q3 7-1 15')}${hand(184, 143)}`,
  rose: () => `<path d="M184 82q4 40-1 78" fill="none" stroke="#2d7d4a" stroke-width="3.600"/><path d="M186 112c4-10 11-12 15-10-1 9-7 14-15 10ZM184 124c-5-9-12-10-15-7 2 8 8 12 15 7Z" fill="#2d7d4a" stroke-width="1.200"/>
    ${[0, 72, 144, 216, 288].map((r) => `<path d="M184 66c-9-3-12-13-7-19 5-4 9-4 14 0 5 6 2 16-7 19Z" fill="${red}" transform="rotate(${r} 184 66)"/>`).join('')}<circle cx="184" cy="66" r="6.500" fill="${gold}"/>${dots([[182, 65], [186, 65], [184, 68.5]], .8, line)}${hand(184, 143)}`,
  tulip: () => `<path d="M184 78q-3 40 0 82" fill="none" stroke="#2d7d4a" stroke-width="3.600"/><path d="M184 118c4-15 11-20 17-20-1 13-7 22-17 20Z" fill="#2d7d4a" stroke-width="1.200"/><path d="M169 46q7 3 9 8 3-10 6-13 3 3 6 13 2-5 9-8c2 20-3 34-15 34s-17-14-15-34Z" fill="${gold}"/><path d="M184 41c6 10 6 27 0 39-6-12-6-29 0-39Z" fill="${red}"/>${hand(184, 143)}`,
  halberd: () => `<path d="M181 50h6v110h-6Z" fill="${gold}"/><path d="M184 28l7 18-7 10-7-10Z" fill="#e9eef5"/><path d="M187 56c10 0 13 8 12 18-4-5-8-6-12-6ZM181 56c-10 0-13 8-12 18 4-5 8-6 12-6Z" fill="#e9eef5"/><path d="M177 74h14v5h-14Z" fill="${red}"/>${hand(184, 143)}`,
  leaf: () => `<path d="M184 84v76" fill="none" stroke="#2d7d4a" stroke-width="3.600"/><path d="M184 36c15 14 17 32 0 52-17-20-15-38 0-52Z" fill="#2d7d4a"/>${thin('M184 42v44M184 58l8-6M184 58l-8-6M184 70l9-7M184 70l-9-7', 'stroke="#fff"')}${hand(184, 143)}`,
  arrow: () => `<path d="M182 48h5v112h-5Z" fill="${gold}"/><path d="M184.500 29l9 20h-18Z" fill="#e9eef5"/><path d="M187 86l12 9v17l-12-9ZM182 86l-12 9v17l12-9Z" fill="${red}"/>${thin('M187 92l12 9M187 98l12 8M182 92l-12 9M182 98l-12 8')}${hand(184, 143)}`,
};

/** Rostro: el mismo oficio de línea para los doce, con cejas y boca propias. */
function face({ lady }) {
  const eye = `<path d="M109 ${lady ? 98 : 97.5}q6-5.500 12 0-6 4.500-12 0Z" fill="#fff" stroke-width="1"/><circle cx="115.500" cy="97.300" r="2.200" fill="${line}" stroke="none"/>${thin(lady ? 'M107.500 91.500q7-5 14-.5M108.500 97q6-5.500 13 .5' : 'M107 92q7-5 14 0M109 101.500q5 2.500 10 .5')}`;
  return `<path d="M105 78h40v23c0 14-9 25-20 28-11-3-20-14-20-28Z" fill="${skin}"/>
    ${lady ? '<g fill="#f2a79d" stroke="none"><circle cx="111" cy="108" r="4"/><circle cx="139" cy="108" r="4"/></g>' : ''}
    ${mirror(eye)}${thin('M122.500 95q0 8-2.500 13 2.500 3 5 1.500 2.500 1.500 4.500-.5')}`;
}
const lips = `<path d="M118 116.500q4-3 7-1 3-2 7 1-7 6.500-14 0Z" fill="${red}" stroke-width=".9"/>${thin('M118.500 116.500q6.500 1.800 13 0')}`;

/** Rizo lateral, que cae junto a la cara y se enrolla. */
const curls = (hair, low = 0) => mirror(`<path d="M107 76c-13 1-18 14-15 ${29 + low}-8 1-12 10-7 17 6 7 18 5 20-4 1-8 0-22 1-${30 + low}Z" fill="${hair}"/>
  ${thin(`M103 82c-6 8-7 17-5 ${26 + low}M98 82c-5 8-6 15-4 ${24 + low}M99 ${111 + low}c4 6-6 11-9 4-1-4 4-6 6-2`)}`);

const belt = (b) => `<path d="M51 165h148v10H51Z" fill="${gold}"/>${[...Array(9)].map((_, i) => `<path d="M${61 + i * 16} 167l5 8h-10Z" fill="${b}" stroke-width=".9"/>`).join('')}`;

function robe({ a, b }) {
  return `<path d="M51 175v-25c8-15 27-23 53-27h42c26 4 45 12 53 27v25Z" fill="url(#f)"/>
    ${mirror(`<path d="M51 175v-25c5-9 13-15 24-20 8 13 11 28 11 45Z" fill="url(#d)"/>
      <path d="M75 130c8 13 11 28 11 45h8c0-18-4-34-11-48Z" fill="${gold}"/>${thin('M79.500 128.500c8 14 11 29 11 46')}`)}`;
}

function king(suit, d) {
  const long = suit % 2 === 0;
  return `${robe(d)}
    ${mirror(`<path d="M103 121c-9 1-15 4-19 9 11 18 24 29 41 34v-20Z" fill="#fff"/>${[[96, 131], [104, 141], [114, 150], [107, 130]].map(([x, y]) => `<path d="M${x} ${y}l2.500 6h-5Z" fill="${line}" stroke="none"/>`).join('')}`)}
    ${curls(d.hair)}${face({})}
    <path d="M105 100c1 7 6 10 12 9 3-2 13-2 16 0 6 1 11-2 12-9 5 22-2 ${long ? 44 : 38}-20 ${long ? 54 : 46}-18-${long ? 10 : 8}-25-${long ? 32 : 24}-20-${long ? 54 : 46}Z" fill="${d.hair}"/>
    ${mirror(thin(`M108 112c1 13 6 24 13 ${long ? 33 : 26}M113 114c1 11 5 20 10 ${long ? 28 : 21}`))}${thin(`M125 122v${long ? 28 : 20}`)}
    <path d="M118 117q7-3 14 0-7 6-14 0Z" fill="${red}" stroke-width=".9"/>
    ${mirror(`<path d="M125 111c-6-3-14 0-18 7 7 2 14 1 18-3Z" fill="${d.hair}"/>${thin('M122 113q-6 0-11 4')}`)}
    <path d="M103 68c-4-26 48-26 44 0Z" fill="${d.b === black ? red : d.b}"/>${thin('M114 64q2-12 11-15 9 3 11 15', 'stroke="#fff"')}
    <path d="M102 71l-8-28 13 11 7-15 11 14 11-14 7 15 13-11-8 28Z" fill="${gold}"/>${mirror(thin('M106 68l-4-13M115 66l-1-14'))}
    ${dots([[94, 42], [114, 38], [136, 38], [156, 42]], 3.2, '#fff')}<path d="M123 52v-8h-5v-4h5v-6h4v6h5v4h-5v8Z" fill="${gold}"/>
    <path d="M100 70q25-6 50 0v10q-25-6-50 0Z" fill="${gold}"/>${dots([[106, 74], [144, 74]], 2.4, blue)}<path d="M125 67.500l5 4-5 4-5-4Z" fill="${red}" stroke-width="1"/>${dots([[114, 72.5], [136, 72.5]], 1.8, '#fff')}`;
}

function queen(suit, d) {
  return `${robe(d)}
    <path d="M100 122q25 12 50 0l8 6c-6 18-18 29-33 34-15-5-27-16-33-34Z" fill="${gold}"/>
    <path d="M104 126q21 10 42 0c-3 14-11 23-21 28-10-5-18-14-21-28Z" fill="${skin}"/>
    <path d="M115 120h20v9q-10 8-20 0Z" fill="${skin}"/>
    ${dots([[106, 131], [111, 135], [117, 138], [125, 139.5], [133, 138], [139, 135], [144, 131]], 2.1, '#fff')}<path d="M125 142l4 5-4 6-4-6Z" fill="${red}" stroke-width="1"/>
    ${mirror(`<path d="M110 70c-19 2-25 22-22 40 1 9-5 13-3 22 2 8 14 10 20 2 4-7 1-15 1-24V80Z" fill="${d.hair}"/>
      ${thin('M103 80c-9 9-10 21-7 33 2 8-4 12-2 18M98 79c-7 9-8 20-6 31M102 96c-3 9 1 17 0 26-1 6-6 8-10 5')}`)}
    ${face({ lady: true })}${lips}
    <path d="M104 88c-1-16 42-16 42 0-6-7-14-9-21-9s-15 2-21 9Z" fill="${d.hair}"/>${mirror(thin('M108 83q7-6 17-6'))}
    ${mirror(`<path d="M97 72c-9 8-13 20-13 33-7-16-3-33 9-41Z" fill="#fff"/>${thin('M92 70c-7 8-9 17-9 27')}`)}
    <path d="M102 71l-6-20 12 8c2-6 4-10 7-13 4 3 6 6 10 13 4-7 6-10 10-13 3 3 5 7 7 13l12-8-6 20Z" fill="${gold}"/>
    ${dots([[96, 50], [115, 45], [135, 45], [154, 50]], 3, d.a)}<path d="M125 41l5 8-5 9-5-9Z" fill="${red}"/>
    <path d="M100 69q25-6 50 0v8q-25-6-50 0Z" fill="${gold}"/>${dots([[107, 72], [116, 70.5], [125, 70], [134, 70.5], [143, 72]], 1.9, '#fff')}`;
}

function jack(suit, d) {
  return `${robe(d)}
    ${mirror(`<path d="M104 120c-8 1-14 3-18 8 8 16 22 24 39 28v-20Z" fill="${d.b}"/><path d="M106 118l-14 9c8 11 19 18 33 22v-16Z" fill="#fff"/>${thin('M99 124l9 14M105 121l8 18M111 122l6 21')}`)}
    ${dots([[125, 154], [125, 161]], 2, '#fff')}
    ${curls(d.hair, 3)}${face({})}${lips}
    <path d="M104 88c2-12 40-12 42 0-7-5-14-6-21-6s-14 1-21 6Z" fill="${d.hair}"/>${mirror(thin('M109 84q7-4 16-4'))}
    <path d="M97 72c-6-18 6-31 29-31 20 0 34 12 28 31Z" fill="${d.a}"/>${thin('M108 68c-2-11 4-20 14-23M142 68c2-10-2-18-10-22M125 67V46', `stroke="${gold}"`)}
    <path d="M94 72q31-10 62 0v9q-31-10-62 0Z" fill="${gold}"/>${mirror(`<path d="M106 71l4 3.500-4 3.500-4-3.500Z" fill="${d.b}" stroke-width=".9"/>`)}<path d="M125 67.500l5 4-5 4-5-4Z" fill="${red}" stroke-width=".9"/>
    <path d="M143 66c2-20 10-32 23-34 5 6 1 12-3 13 3 4-1 9-5 10 1 6-6 11-15 11Z" fill="${suit % 2 ? '#fff' : red}"/>${thin('M145 65c4-12 10-22 19-30M151 53l-1-7M156 46l0-7M152 53l9-1M157 45l7-1')}`;
}

export function courtHalf(rank, suit) {
  const d = DRESS[suit];
  const [draw, prop] = rank === 13 ? [king, d.K] : rank === 12 ? [queen, d.Q] : [jack, d.J];
  return { defs: cloth(d.a, d.b), art: `${draw(suit, d)}${PROPS[prop]()}${belt(d.b)}` };
}

export function jokerArt() {
  const bell = (x, y, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${gold}"/>${thin(`M${x - r * .7} ${y + 1}h${r * 1.4}M${x} ${y + 1}v${r * .6}`)}`;
  return `<defs><pattern id="h" width="22" height="34" patternUnits="userSpaceOnUse" patternTransform="translate(4 8)"><path d="M0 0h22v34H0Z" fill="${red}"/><path d="M11 0l11 17-11 17L0 17Z" fill="${blue}"/><path d="M0 17h22M11 0v34" stroke="${gold}" stroke-width="1.400" stroke-dasharray="3 3"/></pattern></defs>
  <g stroke="${line}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" transform="translate(0 2)">
    <path d="M63 288c0-44 16-74 44-82h36c28 8 44 38 44 82Z" fill="url(#h)"/>
    <path d="M63 288q62 12 124 0v-9q-62 12-124 0Z" fill="${gold}"/>
    ${mirror(`<path d="M125 202c-26-6-46 0-58 14l8 16 13-5 3 16 15-8 8 15 11-12Z" fill="${gold}"/>${thin('M118 207l-39 22M120 212l-26 29M123 216l-8 32')}${bell(74, 235, 6)}${bell(91, 246, 6)}${bell(113, 252, 6)}`)}
    <path d="M110 188h30v20q-15 12-30 0Z" fill="${skin}"/>
    <path d="M95 136h60v30c0 22-14 37-30 41-16-4-30-19-30-41Z" fill="${skin}"/>
    <g fill="#f08f84" stroke="none"><circle cx="105" cy="177" r="6.500"/><circle cx="145" cy="177" r="6.500"/></g>
    ${mirror(`<path d="M102 159q8-8 17 0-8 6-17 0Z" fill="#fff" stroke-width="1.300"/><circle cx="111" cy="159" r="3" fill="${line}" stroke="none"/><path d="M100 149q9-9 19-2" fill="none"/>${thin('M110 163.500v8')}`)}
    <path d="M125 157c-1 7-7 12-3 17 4 3 8 1 8-2" fill="none" stroke-width="1.600"/>
    <path d="M106 181q19 9 38 0-4 17-19 17t-19-17Z" fill="${red}"/><path d="M111 184q14 5 28 0-3 5-14 5t-14-5Z" fill="#fff" stroke-width="1"/>
    <path d="M94 146c-3-34-24-46-46-30-3 2-6 8-5 14 10-8 20-6 23 4 4 18 14 28 28 30Z" fill="${blue}"/>${thin('M88 140c-5-18-18-26-32-20')}
    <path d="M156 146c3-34 24-46 46-30 3 2 6 8 5 14-10-8-20-6-23 4-4 18-14 28-28 30Z" fill="${red}"/>${thin('M162 140c5-18 18-26 32-20')}
    <path d="M91 142c-2-46 14-76 44-86 8 0 14 4 15 10-12-1-16 8-9 20 12 18 18 34 18 56Z" fill="${gold}"/>${thin('M104 136c1-32 11-56 30-72M125 134c-2-22 0-38 8-50M144 135c0-14-3-28-9-40')}
    <path d="M89 139q36-13 72 0v11q-36-13-72 0Z" fill="#fff"/>${[98, 111, 125, 139, 152].map((x, i) => `<circle cx="${x}" cy="${[141.5, 138.5, 137.5, 138.5, 141.5][i]}" r="2.600" fill="${i % 2 ? red : blue}" stroke-width="1"/>`).join('')}
    ${bell(42, 137)}${bell(208, 137)}${bell(153, 73)}
  </g>`;
}
