// El código de la sala, cifra por cifra.
import { h } from '../../../ui/dom.js';
import { CODE_LENGTH } from '../protocol.js';

/** hidden: el que este equipo ya sabe no se muestra. */
export const digits = (code, hidden = false) => Array.from({ length: CODE_LENGTH }, (_, i) =>
  h('b', { class: i < code.length ? (hidden ? 'dot' : '') : i === code.length ? 'empty next' : 'empty' }, i < code.length ? (hidden ? '•' : code[i]) : ''));
