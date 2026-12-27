// Sienta la conversación (js/talk) a la mesa que se ve: le da el reloj, lo ya oído en otras partidas, la voz de Luisa y los globos.
import { Dialogue } from '../talk/dialogue.js';
import { canSpeak, hush, speak } from '../ui/speech.js';
import { loadHistory, loadPhrases, savePhrases } from './storage.js';

const now = () => performance.now();

export class Talker {
  /** busy(): la persona tiene una carta en el aire. facts: lo que se sabe de este modo y va con cada momento (final, si es la final del torneo; season, cómo llegan a esta fecha del tour). dialogue: cómo se conversa, si no es como siempre (talk/dialogue.js). */
  constructor({ busy, facts = {}, dialogue = {} }) {
    this.facts = facts;
    this.dialogue = new Dialogue({ ...dialogue, used: loadPhrases(), onUse: savePhrases, past: loadHistory(), free: () => !busy() && canSpeak() });
  }

  /** Lo que acaba de pasar en la mesa. */
  tell(event, state) {
    this.state = state;
    if (event.type === 'deal') hush();
    this.#show(this.dialogue.on({ ...event, ...this.facts }, state, now()));
  }

  /** Luisa va a hablar: los globos le ceden la palabra. voice: promesa con los ms que dura, 0 si no sonó. guess: cuánto suele durar, mientras se sabe. */
  luisa(voice, guess) {
    if (!voice) return;
    hush();
    const mine = this.voice = {}, until = (at) => { this.dialogue.on({ type: 'luisa', until: at }, this.state, now()); this.#wait(); };
    until(now() + guess);
    voice.then((ms) => { if (this.voice === mine) until(ms ? now() + ms : -Infinity); });
  }

  #show(lines) {
    for (const x of lines) speak(x.seat, this.state.players[x.seat], x.text, x.to - x.at, x.acts);
    this.#wait();
  }
  #wait() {
    clearTimeout(this.timer);
    const at = this.dialogue.nextAt;
    if (at !== null) this.timer = setTimeout(() => this.#show(this.dialogue.tick(now())), Math.max(0, at - now()));
  }

  stop() { clearTimeout(this.timer); this.voice = null; hush(); }
}
