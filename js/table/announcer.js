// La voz dice una de las frases de la ocasión, nunca la misma que la última vez.
import { playVoice } from '../audio/index.js';
import { pickLine } from '../audio/voice.js';
import { pickTessa } from '../tessa/voice.js';
import { lastVoice, loadCheers, rememberCheer, rememberVoice } from '../save/storage.js';

/** Devuelve una promesa con los ms que dura, 0 si no llegó a sonar; o null si no había nada que decir. */
export function announce(key, lines) {
  const line = pickLine(lines, lastVoice(key));
  if (!line) return null;
  rememberVoice(key, line.file);
  return playVoice(line.file);
}

/** Tessa exclama algo de esa ocasión: { id, text, voice }, con la misma promesa; o null si todo lo que podría decir está muy fresco. */
export function exclaim(occasion) {
  const line = pickTessa(occasion, loadCheers());
  if (!line) return null;
  rememberCheer(line.id);
  return { id: line.id, text: line.text, voice: playVoice(line.file) };
}
export const canExclaim = (occasion) => !!pickTessa(occasion, loadCheers());
/** Lo que necesita para asomarse (js/tessa/ui/peek.js). */
export const tessaSays = { exclaim, canExclaim };
