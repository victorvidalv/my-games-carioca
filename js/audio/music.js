// Toca las grabaciones. Sólo el tema actual está decodificado en memoria.
const LEAD = .5; // respiro antes de que parta un tema

export class Player {
  /** load(theme) entrega los bytes; onStart avisa que empezó a sonar; onEnd, que terminó; onMissing, que no se pudo cargar; loop() dice si se repite. */
  constructor(ctx, out, { load, onStart, onEnd, onMissing, loop }) {
    Object.assign(this, { ctx, out, load, onStart, onEnd, onMissing, loop, theme: null, buffer: null, node: null, loading: false, from: 0, turn: 0 });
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
    if (this.theme !== theme) Object.assign(this, { theme, buffer: null, from: 0 });
    if (from !== undefined) this.from = Math.max(0, Math.min(from, theme.seconds - .5));
  }

  /** Toca el tema desde un segundo; sin él, sigue donde quedó o parte de cero si es otro. */
  async play(theme, from) {
    if (this.theme === theme && from === undefined && (this.node || this.loading)) return;
    this.cue(theme, from);
    if (!this.buffer) {
      const mine = this.turn;
      this.loading = true;
      try {
        const bytes = await this.load(theme);
        if (mine !== this.turn) return; // saltó de tema durante la descarga
        const buffer = await this.ctx.decodeAudioData(bytes);
        if (mine !== this.turn) return; // mientras cargaba se pidió otra cosa
        this.buffer = buffer;
      } catch {
        if (mine === this.turn) { this.loading = false; this.onMissing(); }
        return;
      }
      this.loading = false;
    }
    this.start();
  }

  start() {
    const { ctx } = this, node = ctx.createBufferSource(), bus = ctx.createGain();
    this.at = ctx.currentTime + (this.from ? .05 : LEAD);
    node.buffer = this.buffer;
    // Al retomar a la mitad entra con suavidad; desde el principio, tal como se grabó.
    if (this.from) { bus.gain.setValueAtTime(0, this.at); bus.gain.linearRampToValueAtTime(1, this.at + .25); }
    node.connect(bus).connect(this.out);
    node.onended = () => {
      bus.disconnect();
      if (this.node !== node) return; // la pararon: no terminó sola
      this.node = null;
      this.from = 0;
      if (this.loop()) this.start();
      else this.onEnd();
    };
    node.start(this.at, this.from);
    Object.assign(this, { node, bus });
    this.onStart();
  }

  /** Calla y recuerda por dónde iba. */
  pause() {
    this.turn++;
    this.loading = false;
    const { node, bus, ctx } = this;
    if (!node) return;
    this.from = this.position;
    this.node = null;
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(0, ctx.currentTime, .12);
    node.stop(ctx.currentTime + .8);
  }
}
