// La mesa de una fecha del tour: lleva la ciudad, los rivales saben cómo va la tabla y Tessa se asoma mientras ellos juegan.
import { POINTS } from '../../engine/league.js';
import { announce, canExclaim, exclaim } from '../../table/announcer.js';
import { ME } from '../../table/table-base.js';
import { TableController } from '../../table/table.js';
import { hushVoice, voiceBusy } from '../../audio/index.js';
import { leagueEndLines, leagueRoundLines } from '../../audio/voice.js';
import { cheerFor, faceFor } from '../../tessa/cheer.js';
import { showFinale } from '../../ui/finale.js';
import { bubbled, canSpeak } from '../../ui/speech.js';
import { hideCheer, showCheer } from '../../tessa/ui/cheer.js';
import { pose } from '../../tessa/poses.js';

const CHEER_MS = 2300; // lo que se ve Tessa cuando se asoma: cabe en el turno de un rival

export class TourTable extends TableController {
  /** opts: lo de siempre y date, la fecha, desde 1; season, cómo llegan los tres (talk/season.js); city, la ciudad (tessa/cities.js); onDone(), después del podio. */
  constructor(root, game, opts) { super(root, game, opts, { talk: { facts: { season: opts.season } } }); }

  destroy() { hideCheer(); super.destroy(); }

  get city() { return this.opts.city.name; }
  get label() { return `${this.city} · ${super.label}`; }

  announceRound() {
    const { rounds, roundIndex: i } = this.s;
    return announce(`ronda-${rounds[i]}`, leagueRoundLines(rounds[i], i + 1, rounds.length, this.opts.date));
  }
  endLines(how) {
    const mine = this.game.ranking.find((r) => r.player === ME);
    return leagueEndLines(mine.place, mine.place === 1 && how === 'tie');
  }

  /** Tessa se asoma si pasó algo que lo merezca y nadie más está hablando. */
  cheer() {
    if (voiceBusy() || !canSpeak() || bubbled()) return;
    const memo = this.ui.tessa ??= { said: [], tried: [] }, now = cheerFor(this.s, memo, Math.random, canExclaim), line = now && exclaim(now.id), face = line && faceFor(line.id, memo);
    this.save();
    if (!line) return;
    showCheer({ text: line.text, face: pose(face, this.opts.city.wear), ms: CHEER_MS });
    this.talker.luisa(line.voice.then((ms) => Math.max(ms, CHEER_MS)), CHEER_MS); // los globos esperan a que termine
  }
  cpusDone() { hideCheer(); }

  /** El podio en la ciudad; después siguen los resultados de la fecha. */
  async finale() {
    this.talker.stop();
    const { said } = this.opts.onFinish(this.downs);
    await showFinale(this.game, [], () => this.celebrate(0), { said, league: { city: this.opts.city, points: POINTS[this.game.places[ME] - 1] } });
    hushVoice();
    if (this.alive) this.opts.onDone();
  }
}
