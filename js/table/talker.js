// Sienta la conversación (js/talk) a la mesa que se ve: le da el reloj, lo ya oído en otras partidas, la voz de Luisa y los globos.
import { Dialogue } from '../talk/dialogue.js';
import { canSpeak, hush, speak } from '../ui/speech.js';
import { loadHistory, loadPhrases, savePhrases } from '../save/storage.js';

const now = () => performance.now();

export class Talker {
  /**
   * busy(): la persona tiene una carta en el aire. facts: lo que se sabe de este modo y va con cada momento (final, si es la final del torneo; season, cómo llegan a esta fecha del tour). dialogue: cómo se conversa, si no es como siempre (talk/dialogue.js).
   * voices: los personajes que además se oyen, { [id]: { ms(texto): cuánto dura su audio; play(texto, ms): lo hace sonar, y true si ya mostró el texto; hush(): lo corta } }.
   */
  constructor({ busy, facts = {}, dialogue = {}, voices = {} }) {
    Object.assign(this, { facts, voices });
    this.dialogue = new Dialogue({ ...dialogue, spoken: (id, text) => voices[id]?.ms(text) ?? 0, used: loadPhrases(), onUse: savePhrases, past: loadHistory(), free: () => !busy() && canSpeak() });
  }

  /** Lo que acaba de pasar en la mesa. */
  tell(event, state) {
    this.state = state;
    if (event.type === 'deal') this.#hush();
    this.#show(this.dialogue.on({ ...event, ...this.facts }, state, now()));
  }

  /** Luisa va a hablar: los globos le ceden la palabra. voice: promesa con los ms que dura, 0 si no sonó. guess: cuánto suele durar, mientras se sabe. */
  luisa(voice, guess) {
    if (!voice) return;
    this.#hush();
    const mine = this.voice = {}, until = (at) => { this.dialogue.on({ type: 'luisa', until: at }, this.state, now()); this.#wait(); };
    until(now() + guess);
    voice.then((ms) => { if (this.voice === mine) until(ms ? now() + ms : -Infinity); });
  }

  #show(lines) {
    for (const x of lines) {
      const player = this.state.players[x.seat], ms = x.to - x.at;
      if (!this.voices[player.character]?.play(x.text, ms)) speak(x.seat, player, x.text, ms, x.acts);
    }
    this.#wait();
  }
  #hush() { hush(); for (const voice of Object.values(this.voices)) voice.hush(); }
  #wait() {
    clearTimeout(this.timer);
    const at = this.dialogue.nextAt;
    if (at !== null) this.timer = setTimeout(() => this.#show(this.dialogue.tick(now())), Math.max(0, at - now()));
  }

  /** Con la partida terminada y los globos callados: { player, text } de quien se despide, o null. */
  goodbye(state, seat, won) { return this.dialogue.goodbye(state, seat, won); }

  stop() { clearTimeout(this.timer); this.voice = null; this.#hush(); }
}
