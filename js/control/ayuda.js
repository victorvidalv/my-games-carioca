// Todos los botones del control, en una ventana. Se abre con Menú.
import { $, h } from '../ui/dom.js';
import { optionDialog } from '../ui/option-dialog.js';
import { keycap } from './franja.js';

const TABLE = [[['cruz'], 'Moverte entre tus cartas, la mesa y los botones'], [['LB', 'RB'], 'Robar del mazo o tomar del pozo'], [['A'], 'Elegir una carta o ponerla'], [['LT'], 'Sugerir: arma tus grupos'],
  [['Y'], 'Bajarte y, después, agregar a la mesa'], [['X'], 'Botar la carta marcada'], [['B'], 'Soltar o devolver'], [['RT'], 'Ordenar tu mano']];
const MENUS = [[['cruz'], 'Moverte'], [['A'], 'Elegir'], [['B'], 'Volver'], [['LB', 'RB'], 'Cambiar de pestaña']];

const list = (title, rows) => h('section', {}, h('h3', {}, title), h('dl', {}, rows.map(([keys, what]) => h('div', {}, h('dt', {}, keys.map(keycap)), h('dd', {}, what)))));

export function toggleHelp() {
  const open = $('dialog.control-ayuda[open]');
  if (open) return open.close();
  optionDialog('Jugar con el control', { focus() {} }, h('div.control-listas', {}, list('En la mesa', TABLE), list('En los menús', MENUS)),
    h('p', {}, 'Abajo siempre se ve qué hace cada botón en ese momento.')).classList.add('control-ayuda');
}
