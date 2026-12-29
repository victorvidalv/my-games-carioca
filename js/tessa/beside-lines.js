// Lo que Tessa dice cuando está al lado de una mesa, los sábados en Individual y el Torneo, además de lo que exclama en el Tour (voice.js). Las ocasiones están en cheer.js. Si conversa (charla), también cuenta lo que contaría jugando (chat, en table-lines.js).
//   ocasión: { id: [frase, cara] }   (el audio, voice/y-<id>.m4a)
// Reglas: que sea cierto con lo que está a la vista de todos, sin nombres, sin pistas ni cartas de nadie, y hasta 75 letras.
import { DRAFT } from './draft.js';
import { TABLE } from './table-lines.js';

const BESIDE = {
};

/** Lo de esa ocasión: [{ id, text, face, file }]. Sin audio, file es null. */
export const besideLines = (occasion) => [
  ...Object.entries({ ...BESIDE[occasion], ...(occasion === 'charla' && TABLE.chat) }).map(([id, [text, face]]) => ({ id, text, face, file: `voice/y-${id}.m4a` })),
  ...[...(DRAFT.lado[occasion] ?? []), ...(occasion === 'charla' && DRAFT.mesa.chat || [])].map(([text, face], i) => ({ id: `lado-${occasion}-${i + 1}`, text, face, file: null })),
];
/** Las ya grabadas. */
export const BESIDE_LINES = Object.entries(BESIDE).flatMap(([x, own]) => besideLines(x).filter((l) => own[l.id]));
