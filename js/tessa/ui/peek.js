// Tessa al lado de una mesa: se asoma mientras juega un rival, si pasó algo que lo merezca y nadie más está hablando. Cuándo, lo decide cheer.js.
import { voiceBusy } from '../../audio/index.js';
import { bubbled, canSpeak } from '../../ui/speech.js';
import { BESIDE, cheerFor, faceFor } from '../cheer.js';
import { pose } from '../poses.js';
import { hideCheer, showCheer } from './cheer.js';
import { showsFor } from './talk.js';

const CHEER_MS = 2300; // lo que se ve en el Tour: cabe en el turno de un rival

/** La misma mesa, con ella mirando. opts.tessa: con qué ropa está (poses.js), o null si no está. voice: { exclaim, canExclaim } (table/announcer.js). skip: ocasiones que en esa mesa no serían ciertas. pace: cuánto habla (cheer.js). */
export const withTessa = (Table, { exclaim, canExclaim }, skip = [], pace = BESIDE) => class extends Table {
  destroy() { hideCheer(); super.destroy(); }
  cheer() {
    const { tessa } = this.opts;
    if (!tessa || performance.now() - (this.cheered ?? -Infinity) < pace.rest || voiceBusy() || !canSpeak() || bubbled()) return;
    const memo = this.ui.tessa ??= { said: [], tried: [] }, beside = !!pace.all, now = cheerFor(this.s, memo, Math.random, (id) => canExclaim(id, beside), skip, pace), line = now && exclaim(now.id, beside), face = line && (line.face ?? faceFor(line.id, memo)), shows = beside ? showsFor(line?.text ?? '') : CHEER_MS;
    this.save();
    if (!line) return;
    this.cheered = performance.now();
    showCheer({ text: line.text, face: pose(face, tessa), ms: shows });
    this.talker.luisa(line.voice.then((ms) => Math.max(ms, shows)), shows); // los globos esperan a que termine
  }
  cpusDone() { if (!pace.all) hideCheer(); } // de visita, termina lo que estaba diciendo
};
