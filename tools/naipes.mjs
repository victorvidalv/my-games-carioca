// Arma las cartas ilustradas (ases, J, Q, K y jokers) dentro del marco de js/ui/deck.js y las deja en img/cards.
// Uso: node tools/naipes.mjs <carpeta con JS.svg, QH.svg…> <carpeta con Joker-Luna.svg…>
//      node tools/naipes.mjs ases     (sólo los ases, desde tools/ases.png)
// Sólo hace falta si cambian los dibujos o el marco. Necesita Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cardSvg, corner, jokerCorner, JOKERS, pip, twoWay } from '../js/ui/deck.js';
import { rankLabel } from '../js/engine/cards.js';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [courts, jokers] = process.argv.slice(2);
const FRAME = 'x="51" y="27" width="148" height="296"';

/** Media figura del original, sin su marco ni sus números. Se repite girada, como en todo naipe inglés. */
function art(file) {
  const svg = readFileSync(file, 'utf8').replaceAll('xlink:href', 'href');
  const defs = svg.slice(svg.indexOf('<defs>'), svg.indexOf('</defs>') + 7);
  const id = defs.match(/<g id="(\w+)"/)[1];
  const color = svg.match(/height="28" rx="14" fill="(#\w+)"/)?.[1] ?? '#19294b';
  // El centro del original (180, 252) va al centro de la carta (125, 175).
  const place = (scale) => `<g transform="translate(125 175) scale(${scale}) translate(-180 -252)"><g clip-path="url(#top)"><use href="#${id}"/></g></g>`;
  return { defs: `${defs}<clipPath id="top"><path d="M0 0h360v252H0Z"/></clipPath>`, place, color };
}
const belt = (color, x, w) => `<rect x="${x}" y="170" width="${w}" height="10" fill="${color}"/><path d="M${x} 171.500h${w}M${x} 178.500h${w}" stroke="#e8c46a" stroke-width="1.200"/>`;
// El fondo de los originales es casi blanco: se lleva a blanco puro para que se funda con la carta.
const white = `<filter id="w" color-interpolation-filters="sRGB"><feComponentTransfer>${['R', 'G', 'B'].map((c) => `<feFunc${c} type="linear" slope="1.03"/>`).join('')}</feComponentTransfer></filter>`;
const blend = 'filter="url(#w)" style="mix-blend-mode:multiply"';

const cards = [];
// Los cuatro ases vienen en una lámina de 2×2 (picas, corazones / tréboles, diamantes) con fondo blanco.
// La página recorta cada dibujo y lo pone donde dice @ASn@.
const sheet = readFileSync('tools/ases.png').toString('base64');
for (const suit of [0, 1, 2, 3]) cards.push([`A${'shcd'[suit]}`, `${white}<g ${blend}>@AS${suit}@</g>${twoWay(corner(1, suit))}`]);
if (courts !== 'ases') {
  for (const [suit, letter] of [...'SHCD'].entries()) for (const rank of [11, 12, 13]) {
    const { defs, place, color } = art(join(courts, `${rankLabel(rank)}${letter}.svg`));
    cards.push([`${rankLabel(rank)}${letter.toLowerCase()}`, `${defs}${white}<clipPath id="f"><rect ${FRAME}/></clipPath><rect ${FRAME} fill="#fffdf6"/>
      <g clip-path="url(#f)"><g ${blend}>${twoWay(place(.64))}</g>${belt(color, 51, 148)}</g>${twoWay(pip(suit, 66, 43, 22))}
      <rect ${FRAME} rx="2" fill="none" stroke="#1f4b99" stroke-width="2"/>${twoWay(corner(rank, suit))}`]);
  }
  for (const name of JOKERS) {
    const { defs, place, color } = art(join(jokers, `Joker-${name[0].toUpperCase()}${name.slice(1)}.svg`));
    cards.push([`joker-${name}`, `${defs}${white}<g ${blend}>${twoWay(place(.66))}</g>${belt(color, 46, 158)}${twoWay(jokerCorner())}`]);
  }
}

const dir = mkdtempSync(join(tmpdir(), 'naipes-'));
writeFileSync(join(dir, 'p.html'), `<meta charset="utf-8"><body><script>
const cards = ${JSON.stringify(cards.map(([n, a]) => [n, cardSvg(a).replace('width="250" height="350"', 'width="400" height="560"')])).replaceAll('</', '<\\/')};
const ACE = { w: 118, h: 138 }; // lo más que ocupa el dibujo en la carta de 250×350
async function aces() {
  const img = new Image(); img.src = 'data:image/png;base64,${sheet}'; await img.decode();
  const W = img.naturalWidth >> 1, H = img.naturalHeight >> 1;
  return [0, 1, 2, 3].map((i) => {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, -(i % 2) * W, -(i >> 1) * H);
    const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; if (Math.min(d[k], d[k + 1], d[k + 2]) < 225) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(ACE.w / w, ACE.h / h);
    const cut = Object.assign(document.createElement('canvas'), { width: w, height: h }); cut.getContext('2d').drawImage(c, -x0, -y0);
    return '<image x="' + (125 - w * k / 2) + '" y="' + (175 - h * k / 2) + '" width="' + w * k + '" height="' + h * k + '" href="' + cut.toDataURL() + '"/>';
  });
}
aces().then((ace) => Promise.all(cards.map(async ([name, art]) => {
  const svg = art.replace(/@AS(\\d)@/, (_, i) => ace[i]);
  const img = new Image(); img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 400, height: 560 }); c.getContext('2d').drawImage(img, 0, 0, 400, 560);
  return name + ' ' + c.toDataURL('image/webp', .86);
}))).then((all) => { document.body.innerHTML = '<pre>' + all.join('\\n') + '\\nFIN</pre>'; }, (e) => { document.body.innerHTML = '<pre>ERROR ' + e + '</pre>'; });
</script>`);
const dom = execFileSync(CHROME, ['--headless=new', `--user-data-dir=${join(dir, 'perfil')}`, '--virtual-time-budget=60000', '--dump-dom', `file://${join(dir, 'p.html')}`], { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const found = [...dom.matchAll(/^(?:.*<pre>)?([\w-]+) data:image\/webp;base64,(\S+)$/gm)];
if (found.length !== cards.length) throw new Error(`Salieron ${found.length} de ${cards.length}: ${dom.slice(-300)}`);
mkdirSync('img/cards', { recursive: true });
let bytes = 0;
for (const [, name, data] of found) { const buf = Buffer.from(data, 'base64'); bytes += buf.length; writeFileSync(`img/cards/${name}.webp`, buf); }
console.log(`${found.length} cartas, ${Math.round(bytes / 1024)} KB`);
