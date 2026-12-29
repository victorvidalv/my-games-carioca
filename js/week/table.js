// La mesa de un minievento: la de siempre, con su propio final y una sola revancha.
//   opts.again: es la revancha · opts.more(): todavía se puede pedir (events.js) · opts.mayExit(): si ya cerró, pregunta antes de salir
import { showFinale } from '../ui/finale.js';
import { TableController } from '../table/table.js';
import { eventLines } from './voice.js';

export class EventTable extends TableController {
  /** Cómo se llama el minievento, y qué dice el final si se gana. Los pone cada uno. */
  get event() { return null; }
  get glory() { return null; }
  /** Mientras quede revancha Luisa no se despide; después, hasta la semana que viene. */
  endLines(how, more) { return how === 'tie' ? super.endLines(how, more) : eventLines(this.event, this.opts.more() ? how : `${how}-bye`); }
  showFinale(stars, onReveal, said, tessa, bye) { return showFinale(this.game, stars, onReveal, { said, bye, again: this.opts.more(), title: this.outcome.how === 'win' ? this.glory : null }); }
}
