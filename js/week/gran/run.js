// El Gran Torneo de punta a punta: el mismo recorrido del modo Torneo (js/modes/torneo/run.js), con su propio cuadro, sus palabras y una sola revancha.
//   on.again: es la revancha · on.more(): todavía se puede pedir (../events.js) · on.late(): ya dieron las 23:00 · on.stop(torneo): lo acaba ahí, anota hasta dónde se llegó y devuelve qué decir · on.mayExit(): pregunta antes de salir, si hace falta · on.over(torneo): anota cómo terminó y devuelve qué decir
import { championOf, ME, stageOf } from '../../engine/tournament.js';
import { STAGES } from '../../engine/rules.js';
import { TournamentRun } from '../../modes/torneo/run.js';
import { peekBracket, showBracket } from '../../modes/torneo/ui/bracket.js';
import { TO } from '../calendar.js';
import { eventLines } from '../voice.js';
import { arena } from './ui/arena.js';

const LOOK = { board: arena, look: 'gran' }, say = (occasion) => [`gran-${occasion}`, eventLines('gran', occasion)];

export class GranRun extends TournamentRun {
  get view() { return { show: (root, x) => showBracket(root, { ...x, ...LOOK }), peek: (t, me) => peekBracket(t, me, LOOK) }; }
  /** La primera fase la acaba de presentar la puerta. */
  opening(stage) { return stage === STAGES.length - 1 ? say('last') : stage ? super.opening(stage) : this.on.rematch ? say('again') : null; }
  get leaving() { return this.on.late() ? 'Salir' : super.leaving; }
  mayExit() { return this.on.mayExit(); }
  /** Desde las 23:00 se termina el duelo en curso y no se empieza otro (Victor). Se cuenta lo que ganó, que no perdió. */
  closed() {
    if (!this.on.late()) return null;
    const won = stageOf(this.t);
    return this.stopped ??= {
      title: won ? `¡Llegaste a ${STAGES[won].at}!` : 'El Gran Torneo ya cerró', said: this.on.stop(this.t),
      line: `${won ? `Hoy ganaste ${won === 1 ? 'un duelo' : `${won} duelos`}. ` : ''}El evento cerró a las ${TO}:00, y el próximo domingo hay otra copa`,
      voice: ['gran-close', eventLines('gran', 'lose-bye').slice(1)], // la que no habla de perder
    };
  }
  closing({ won, at }) {
    const more = this.on.more();
    return {
      title: championOf(this.t) === ME ? '¡La copa es tuya!' : `Quedaste fuera en ${STAGES[at].at}`, said: this.told,
      again: more ? 'Revancha' : null, voice: say(`${won ? 'win' : 'lose'}${more ? '' : '-bye'}`),
    };
  }
}
