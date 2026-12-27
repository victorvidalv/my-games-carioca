// Algo bueno que la persona hizo, comparada consigo misma: la cinta es la de los récords. said: { big, rest }, con big destacado, o null.
import { h } from './dom.js';
import { icon } from './icons.js';

export const ownMark = (said, kind = '') => !!said && h(`p.own-mark${kind}`, {}, icon('ribbon'), h('span', {}, h('b', {}, said.big), said.rest));
