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

/** Tessa exclama algo de esa ocasión: { id, text, face, voice }, con la misma promesa; face, si la frase trae la suya. beside: está al lado de la mesa, y puede decir más cosas; o null si todo lo que podría decir está muy fresco. */
export function exclaim(occasion, beside = false) {
  const line = pickTessa(occasion, loadCheers(), Math.random, beside);
  if (!line) return null;
  rememberCheer(line.id);
  return { id: line.id, text: line.text, face: line.face, voice: line.file ? playVoice(line.file) : Promise.resolve(0) };
}
export const canExclaim = (occasion, beside = false) => !!pickTessa(occasion, loadCheers(), Math.random, beside);
/** Lo que necesita para asomarse (js/tessa/ui/peek.js). */
export const tessaSays = { exclaim, canExclaim };
