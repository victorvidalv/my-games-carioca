// La mesa de una fecha del tour: lleva la ciudad, los rivales saben cómo va la tabla y Tessa se asoma mientras ellos juegan.
import { POINTS } from '../../engine/league.js';
import { announce, tessaSays } from '../../table/announcer.js';
import { ME } from '../../table/table-base.js';
import { TableController } from '../../table/table.js';
import { hushVoice } from '../../audio/index.js';
import { leagueEndLines, leagueRoundLines } from '../../audio/voice.js';
import { showFinale } from '../../ui/finale.js';
import { TOUR } from '../../tessa/cheer.js';
import { withTessa } from '../../tessa/ui/peek.js';

export class TourTable extends withTessa(TableController, tessaSays, [], TOUR) {
  /** opts: lo de siempre y date, la fecha, desde 1; season, cómo llegan los tres (talk/season.js); city, la ciudad (tessa/cities.js); onDone(), después del podio. */
  constructor(root, game, opts) { super(root, game, { ...opts, tessa: opts.city.wear ?? 'normal' }, { talk: { facts: { season: opts.season } } }); }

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

  /** El podio en la ciudad; después siguen los resultados de la fecha. */
  async finale() {
    this.talker.stop();
    const { said } = this.opts.onFinish(this.downs);
    await showFinale(this.game, [], () => this.celebrate(0), { said, bye: this.goodbye, league: { city: this.opts.city, points: POINTS[this.game.places[ME] - 1] } });
    hushVoice();
    if (this.alive) this.opts.onDone();
  }
}
