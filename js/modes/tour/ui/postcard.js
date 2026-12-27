// La postal: al llegar, la ciudad sola y su nombre en grande. Sigue sola a los dos segundos, o al tocarla.
import { h } from '../../../ui/dom.js';
import { CITIES } from '../../../tessa/cities.js';

const STAY_MS = 2300, LATE_MS = 1200; // cuánto se queda, y cuánto se espera la imagen

export function showPostcard(root, { date, done }) {
  const { id, name, country } = CITIES[date];
  let timer = 0, over = false;
  const go = () => { if (over) return; over = true; clearTimeout(timer); done(); };
  const screen = h('button.postcard', { type: 'button', style: `--city:url(../img/tour/${id}.webp);--stay:${STAY_MS}ms`, 'aria-label': `${name}, ${country}. Continuar`, on: { click: go } },
    h('i', { 'aria-hidden': 'true' }), h('span', {}, h('small', {}, `Ciudad ${date + 1} de ${CITIES.length}`), h('strong', {}, name), h('small', {}, country)));
  root.replaceChildren(screen);
  screen.focus({ preventScroll: true, focusVisible: false });
  const img = new Image();
  img.src = `img/tour/${id}.webp`;
  Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, LATE_MS))]).then(() => {
    if (over || !screen.isConnected) return;
    screen.classList.add('ready');
    timer = setTimeout(() => { if (screen.isConnected) go(); }, STAY_MS);
  });
}
