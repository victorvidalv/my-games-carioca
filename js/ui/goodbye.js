// Con qué se despide un rival al terminar la partida, ya en el podio. bye: { player, text, acts } (js/talk/dialogue.js), o null.
import { h } from './dom.js';
import { avatar } from './card-view.js';

export const rivalBye = (bye) => !!bye && h('p.remark.rival-bye', { class: bye.acts ? 'act' : '' }, avatar(bye.player), h('span', {}, bye.text));
