// La voz dice una de las frases de la ocasión, nunca la misma que la última vez.
import { playVoice } from '../audio/index.js';
import { pickLine } from '../audio/voice.js';
import { lastVoice, rememberVoice } from './storage.js';

/** Devuelve si había algo que decir. */
export function announce(key, lines) {
  const line = pickLine(lines, lastVoice(key));
  if (!line) return false;
  rememberVoice(key, line.file);
  playVoice(line.file);
  return true;
}
