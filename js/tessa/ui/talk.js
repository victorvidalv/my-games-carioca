// Lo que dice Tessa cuando juega de pareja: se asoma con su retrato y se oye. La mesa sólo sabe que uno de los que juega tiene voz (js/table/talker.js).
import { playVoice } from '../../audio/index.js';
import { $ } from '../../ui/dom.js';
import { partnerLine } from '../partner.js';
import { pose } from '../poses.js';
import { hideCheer, showCheer } from './cheer.js';

/** Lo que se queda a la vista: alcanza para leerla y para oírla entera (tests/tessa.test.js). */
export const showsFor = (text) => Math.max(2700, 1000 + text.length * 85);

export const tessaVoice = {
  ms: showsFor,
  /** Devuelve si ya mostró el texto. Con el resumen de la ronda abierto sólo se oye: el texto va ahí, como el de todos. */
  play(text) {
    const line = partnerLine(text);
    if (!line) return false;
    if (line.file) playVoice(line.file);
    if ($('dialog.round-end[open]')) return false;
    showCheer({ text, face: pose(line.pose), ms: showsFor(text) });
    return true;
  },
  hush: hideCheer,
};
