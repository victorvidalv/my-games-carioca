// La voz dice una de las frases de la ocasión, nunca la misma que la última vez.
import { playVoice } from '../audio/index.js';
import { pickLine } from '../audio/voice.js';
import { lastVoice, rememberVoice } from './storage.js';

/** Devuelve una promesa con los ms que dura, 0 si no llegó a sonar; o null si no había nada que decir. */
export function announce(key, lines) {
  const line = pickLine(lines, lastVoice(key));
  if (!line) return null;
  rememberVoice(key, line.file);
  return playVoice(line.file);
}
