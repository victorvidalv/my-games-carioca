// El motor publicado (js/app/chatter.js), sentado a la partida simulada: devuelve cada globo con su segundo de entrada y salida, como js/ui/speech.js.
import { Chatter } from '../../js/app/chatter.js';

const READ_MS = 1800;
export const lasts = (text) => 2000 + text.length * 75;

export function today({ rng, used = [], past = [], final = false }) {
  let now = 0;
  const said = [], chat = new Chatter({ rng, now: () => now, used, past, today: () => new Date(2026, 3, 1, 17), onUse: (u) => { memory = u; } });
  let memory = used;
  const cut = (t) => { const last = said.at(-1); if (last && last.to > t) last.to = t; };
  return {
    said, get memory() { return memory; },
    on(e, s, t) {
      now = t;
      if (e.type === 'deal') { chat.newRound(); cut(t); return; }
      if (e.type === 'roundEnd' || e.type === 'gameEnd') { cut(t - 500); return; }
      if (e.type === 'luisa' || e.over) return;
      const x = chat.react(s, { ...e, final });
      if (!x) return;
      const last = said.at(-1), at = last && last.to > t ? Math.max(t, last.at + READ_MS) : t;
      if (last?.at >= at) said.pop(); // todavía no salía: la nueva la reemplaza
      cut(at);
      said.push({ at, to: at + lasts(x.text), seat: x.seat, text: x.text, id: x.id, asked: t });
    },
  };
}
