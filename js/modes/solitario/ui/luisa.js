// La voz de Luisa en el Solitario: elige una frase de la ocasión, distinta de la última, y devuelve su texto para mostrarlo.
import { lastVoice, rememberVoice } from '../../../save/storage.js';
import { playVoice } from '../../../audio/index.js';
import { pickLine } from '../../../audio/voice.js';
import { linesOf } from '../voice.js';

export function announceLine(occasion) {
  const key = `solo-${occasion}`, line = pickLine(linesOf(occasion), lastVoice(key));
  rememberVoice(key, line.file);
  playVoice(line.file);
  return line.text;
}
