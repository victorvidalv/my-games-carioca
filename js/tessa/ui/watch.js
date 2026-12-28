// Tessa mira un juego que no es de mesa: exclama con su voz, y quien la llama muestra el texto y su cara donde no estorbe.
import { voiceBusy } from '../../audio/index.js';
import { faceFor } from '../cheer.js';
import { pose } from '../poses.js';

const memo = {};
/** say(ocasión): elige la frase, la hace sonar y la recuerda (table/announcer.js). wear: con qué ropa anda. */
export function watcher(say, wear) {
  return (occasion) => {
    const line = voiceBusy() ? null : say(occasion);
    return line && { text: line.text, face: pose(faceFor(line.id, memo), wear) };
  };
}
