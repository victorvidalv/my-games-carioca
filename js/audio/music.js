// Toca las grabaciones y mezcla cada una con la que sigue: mientras la que termina baja, la nueva sube.
// En memoria hay una sola decodificada, salvo un momento antes de cada mezcla, en que está también la próxima.
const LEAD = .5;     // respiro antes de que parta un tema si no venía sonando nada
const BLEND = 5;     // cuánto dura la mezcla al terminar un tema
const RISE = 3;      // en cuánto llega arriba el que entra: antes, porque el otro ya viene apagándose solo
const SKIP = 1.6;    // la mezcla cuando alguien salta a otro tema
const READY = 12;    // con cuánta anticipación se decodifica el que sigue
const WATCH_MS = 200;
const STEPS = 16;

/** Entre qué segundos se oye algo: las grabaciones traen silencio al final, y algunas al principio. */
export function audible(buffer) {
  const { sampleRate: rate, length, duration } = buffer, d = buffer.getChannelData(0), size = Math.floor(rate / 10);
  const loud = (i, level) => { // un décimo de segundo, mirando una muestra de cada ocho
    let sum = 0;
    for (let j = i; j < i + size; j += 8) sum += d[j] * d[j];
    return sum / (size / 8) > level * level;
  };
  const most = Math.min(length, rate * 12) - size;
  let from = 0, back = 0;
  while (from < most && !loud(from, .003)) from += size;
  while (back < most && !loud(length - size - back, .01)) back += size;
  if (from >= most || back >= most) return { from: 0, to: duration };
  return { from: from / rate, to: duration - back / rate };
}

/** Sube o baja sin que la suma de los dos temas se hunda a la mitad. Por tramos, que se pueden cortar en cualquier momento. */
function curve({ gain }, t, seconds, up) {
  gain.setValueAtTime(up ? 0 : 1, t);
  for (let i = 1; i <= STEPS; i++) {
    const a = i / STEPS * Math.PI / 2;
    gain.linearRampToValueAtTime(up ? Math.sin(a) : Math.cos(a), t + seconds * i / STEPS);
  }
}

export class Player {
  /**
   * load(theme) entrega los bytes; onStart avisa que empezó a sonar; onEnd, que toca pasar al siguiente; onMissing, que no
   * se pudo cargar; loop() dice si se repite; next(), cuál viene, para tenerlo listo y mezclarlo.
   */
  constructor(ctx, out, { load, onStart, onEnd, onMissing, loop, next }) {
    Object.assign(this, { ctx, out, load, onStart, onEnd, onMissing, loop, next, theme: null, song: null, node: null, loading: false, from: 0, turn: 0, rise: 0 });
    this.coming = null;       // el que sigue: { theme, song, ready }
    this.leaving = new Map(); // los que se van apagando: nodo → su volumen
  }

  /** Segundos del tema que ya sonaron. */
  get position() {
    if (!this.theme) return 0;
    const played = this.node ? Math.max(0, this.ctx.currentTime - this.at) : 0;
    return Math.min(this.theme.seconds, this.from + played);
  }

  /** Deja el tema listo en un segundo dado, en silencio. */
  cue(theme, from) {
    this.pause();
    this.#set(theme, from);
  }

  #set(theme, from) {
    if (this.theme !== theme) Object.assign(this, { theme, song: null, from: 0 });
    if (from !== undefined) this.from = Math.max(0, Math.min(from, theme.seconds - .5));
  }

  /** Toca el tema desde un segundo; sin él, sigue donde quedó o parte de cero si es otro. Si venía sonando uno distinto, se mezclan. */
  async play(theme, from) {
    if (this.theme === theme && from === undefined && (this.node || this.loading)) return;
    const { coming } = this;
    if (this.theme === theme) this.cue(theme, from);
    else {
      this.turn++;
      if (this.node) this.#leave(SKIP, SKIP);
      this.#set(theme, from);
    }
    this.coming = null;
    if (!this.song) {
      const mine = this.turn;
      this.loading = true;
      try {
        const song = coming?.theme === theme ? coming.song ?? await coming.ready : await this.#read(theme);
        if (mine !== this.turn) return; // mientras cargaba se pidió otra cosa
        this.song = song;
      } catch {
        if (mine === this.turn) { this.loading = false; this.onMissing(); }
        return;
      }
      this.loading = false;
    }
    this.#start();
  }

  async #read(theme) {
    const bytes = await this.load(theme);
    if (theme !== this.theme && theme !== this.coming?.theme) return null; // saltó de tema durante la descarga
    const buffer = await this.ctx.decodeAudioData(bytes);
    return { buffer, ...audible(buffer) };
  }

  #start() {
    const { ctx, song } = this, node = ctx.createBufferSource(), up = ctx.createGain(), down = ctx.createGain();
    const fresh = this.from <= song.from, mix = this.leaving.size > 0;
    if (fresh) this.from = song.from;
    this.at = ctx.currentTime + (fresh && !this.rise ? LEAD : .05);
    node.buffer = song.buffer;
    // Al retomar a la mitad entra con suavidad; desde el principio y sin otro sonando, tal como se grabó.
    if (mix) curve(up, this.at, this.rise, true);
    else if (!fresh) { up.gain.setValueAtTime(0, this.at); up.gain.linearRampToValueAtTime(1, this.at + .25); }
    node.connect(up).connect(down).connect(this.out);
    node.onended = () => {
      down.disconnect();
      this.leaving.delete(node);
      if (this.node !== node) return; // la pararon o ya se mezcló: no terminó sola
      this.node = null; // el siguiente no estaba listo
      this.#finish();
    };
    node.start(this.at, this.from);
    Object.assign(this, { node, down, rise: 0 });
    clearInterval(this.timer);
    this.timer = setInterval(() => this.#watch(), WATCH_MS);
    this.onStart();
  }

  /** Cerca del final prepara el que sigue y, llegado el momento, pasa a él. */
  #watch() {
    const left = this.song.to - this.position, blend = () => { this.#leave(Math.max(left, .5), RISE); this.#finish(); };
    if (left > READY) return;
    if (this.loop()) { if (left <= BLEND) blend(); return; }
    const theme = this.next();
    if (!theme) return; // no hay otro: al terminar se verá
    if (this.coming?.theme !== theme) {
      const coming = this.coming = { theme, song: null };
      coming.ready = this.#read(theme);
      coming.ready.then((song) => { coming.song = song; }, () => { /* se verá cuando le toque */ });
    }
    if (left <= BLEND && this.coming.song) blend();
  }

  #finish() {
    clearInterval(this.timer);
    this.from = 0;
    if (this.loop()) this.#start();
    else this.onEnd();
  }

  /** El que suena se apaga de a poco, y el que entre subirá en `rise` segundos. */
  #leave(seconds, rise) {
    const { node, down, ctx } = this;
    curve(down, ctx.currentTime, seconds, false);
    node.stop(ctx.currentTime + seconds + .1);
    this.leaving.set(node, down);
    Object.assign(this, { node: null, rise });
    clearInterval(this.timer);
  }

  /** Calla y recuerda por dónde iba. */
  pause() {
    this.turn++;
    clearInterval(this.timer);
    if (this.node) {
      this.from = this.position;
      this.leaving.set(this.node, this.down);
    }
    Object.assign(this, { node: null, loading: false, coming: null, rise: 0 });
    const t = this.ctx.currentTime;
    for (const [node, { gain }] of this.leaving) {
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(0, t, .12);
      node.stop(t + .8);
    }
    this.leaving.clear();
  }
}
