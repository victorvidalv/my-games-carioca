// La mesa de Individual con Tessa al lado: se asoma como en el Tour, con las mismas ocasiones y el mismo tope (js/tessa/cheer.js).
import { voiceBusy } from '../../audio/index.js';
import { canExclaim, exclaim } from '../../table/announcer.js';
import { TableController } from '../../table/table.js';
import { cheerFor, faceFor } from '../../tessa/cheer.js';
import { pose } from '../../tessa/poses.js';
import { hideCheer, showCheer } from '../../tessa/ui/cheer.js';
import { bubbled, canSpeak } from '../../ui/speech.js';

const CHEER_MS = 2300;

export class IndividualTable extends TableController {
  /** opts: lo de siempre y tessa, si ya se la conoce. */
  destroy() { hideCheer(); super.destroy(); }
  cheer() {
    if (!this.opts.tessa || voiceBusy() || !canSpeak() || bubbled()) return;
    const memo = this.ui.tessa ??= { said: [], tried: [] }, now = cheerFor(this.s, memo, Math.random, canExclaim), line = now && exclaim(now.id);
    const face = line && faceFor(line.id, memo);
    this.save();
    if (!line) return;
    showCheer({ text: line.text, face: pose(face), ms: CHEER_MS });
    this.talker.luisa(line.voice.then((ms) => Math.max(ms, CHEER_MS)), CHEER_MS);
  }
  cpusDone() { hideCheer(); }
}
