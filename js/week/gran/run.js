// El Gran Torneo de punta a punta: el mismo recorrido del modo Torneo (js/modes/torneo/run.js), con su propio cuadro, sus palabras y una sola revancha.
//   on.again: es la revancha · on.more(): todavía se puede pedir (../events.js) · on.late(): ya dieron las 23:00 · on.mayExit(): pregunta antes de salir, si hace falta · on.over(torneo): anota cómo terminó y devuelve qué decir
import { championOf, ME } from '../../engine/tournament.js';
import { STAGES } from '../../engine/rules.js';
import { TournamentRun } from '../../modes/torneo/run.js';
import { peekBracket, showBracket } from '../../modes/torneo/ui/bracket.js';
import { eventLines } from '../voice.js';
import { arena } from './ui/arena.js';

const LOOK = { board: arena, look: 'gran' }, say = (occasion) => [`gran-${occasion}`, eventLines('gran', occasion)];

export class GranRun extends TournamentRun {
  get view() { return { show: (root, x) => showBracket(root, { ...x, ...LOOK }), peek: (t, me) => peekBracket(t, me, LOOK) }; }
  /** La primera fase la acaba de presentar la puerta. */
  opening(stage) { return stage === STAGES.length - 1 ? say('last') : stage ? super.opening(stage) : this.on.rematch ? say('again') : null; }
  get leaving() { return this.on.late() ? 'Salir' : super.leaving; }
  mayExit() { return this.on.mayExit(); }
  closing({ won, at }) {
    const more = this.on.more();
    return {
      title: championOf(this.t) === ME ? '¡La copa es tuya!' : `Quedaste fuera en ${STAGES[at].at}`, said: this.told,
      again: more ? 'Revancha' : null, voice: say(`${won ? 'win' : 'lose'}${more ? '' : '-bye'}`),
    };
  }
}
