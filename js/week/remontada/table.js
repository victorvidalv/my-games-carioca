// La mesa de la remontada: es la de siempre, con otro final.
import { showFinale } from '../../ui/finale.js';
import { TableController } from '../../table/table.js';

export class ComebackTable extends TableController {
  showFinale(stars, onReveal, said) { return showFinale(this.game, stars, onReveal, { said, again: false, title: this.outcome.how === 'win' ? '¡Lo diste vuelta!' : null }); }
}
