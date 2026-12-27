// La cascada del final: las cartas saltan de sus casas y rebotan dejando su estela, como en los solitarios de siempre. Un toque la termina.
import { h } from '../../../ui/dom.js';
import { KING, SUITS } from '../rules.js';
import { faceFor } from './faces.js';

const EVERY = 62, GRAVITY = 2100, BOUNCE = .78; // ms entre dos cartas; px por s²; cuánto conserva al rebotar
const LONGEST = 7500;

/** Las 52, dibujadas una sola vez al tamaño justo. */
async function draw(cw, ch, ratio) {
  return Promise.all(Array.from({ length: SUITS * KING }, async (_, card) => {
    const img = new Image(), to = document.createElement('canvas');
    img.src = faceFor(card, cw);
    await img.decode().catch(() => {});
    to.width = Math.round(cw * ratio); to.height = Math.round(ch * ratio);
    to.getContext('2d').drawImage(img, 0, 0, to.width, to.height);
    return to;
  }));
}

/** board: la mesa ya resuelta. bounce(n): una carta tocó el suelo. Termina cuando se van todas o alguien toca. */
export async function cascade(board, bounce) {
  const { cw, ch, spots } = board.homes, ratio = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  const canvas = h('canvas.cascade', { width: W * ratio, height: H * ratio, 'aria-hidden': 'true' }), pen = canvas.getContext('2d');
  const pictures = await draw(cw, ch, ratio);
  document.body.append(canvas);
  pen.scale(ratio, ratio);
  return new Promise((resolve) => {
    const live = [];
    let sent = 0, start = null, last = 0, bounces = 0, over = false;
    const done = () => {
      if (over) return;
      over = true;
      removeEventListener('keydown', done);
      for (let card = 0; card < 52; card++) board.hide(card);
      canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).finished.catch(() => {}).then(() => canvas.remove());
      resolve();
    };
    const frame = (now) => {
      if (over) return;
      start ??= last = now;
      const span = Math.min(40, now - last) / 1000;
      last = now;
      while (sent < 52 && now - start > sent * EVERY) {
        const suit = sent % SUITS, card = suit * KING + KING - 1 - Math.floor(sent / SUITS), side = Math.random() < .5 ? -1 : 1;
        live.push({ card, x: spots[suit].x, y: spots[suit].y, vx: side * (110 + Math.random() * 330), vy: -Math.random() * 420 });
        board.hide(card);
        sent++;
      }
      for (const c of live) for (let k = 0; k < 2; k++) { // de a medio paso, para que la estela quede tupida
        const t = span / 2;
        c.vy += GRAVITY * t; c.x += c.vx * t; c.y += c.vy * t;
        if (c.y > H - ch) { c.y = H - ch; c.vy *= -BOUNCE; if (bounces++ % 5 === 0) bounce(); }
        pen.drawImage(pictures[c.card], c.x, c.y, cw, ch);
      }
      for (let i = live.length - 1; i >= 0; i--) if (live[i].x < -cw || live[i].x > W) live.splice(i, 1);
      if ((sent === 52 && !live.length) || now - start > LONGEST) return done();
      requestAnimationFrame(frame);
    };
    canvas.addEventListener('pointerdown', done);
    addEventListener('keydown', done);
    requestAnimationFrame(frame);
  });
}
