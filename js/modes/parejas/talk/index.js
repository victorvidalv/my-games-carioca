// La conversación de Parejas. El motor es el de siempre (js/talk) y las parejas, las de js/pairs; aquí está lo que sólo pasa en este modo, por quién le habla a quién:
//   partner.js   la pareja de la persona, a ella
//   foes.js      los dos rivales, entre ellos
//   replies.js   quién contesta y con qué ánimo: de un lado de la mesa al otro, o a su propia pareja
//   tessa.js     lo que sólo nota Tessa, cuando es ella la pareja
//   chronicle.js lo que hay que saber para que todo eso sea cierto
// Lo propio de cada personaje está en js/people/voices/parejas.js.
import { CADENCE } from '../../../talk/director.js';
import { SCENES } from '../../../talk/scenes.js';
import { teamScenes } from '../../../pairs/talk.js';
import { PairsChronicle } from './chronicle.js';
import { FOES, notToPal } from './foes.js';
import { PARTNER, notToMate } from './partner.js';
import { withReplies } from './replies.js';
import { voice } from '../../../tessa/partner.js';
import { inTwo, TESSA_SCENES } from './tessa.js';

export const PAIR_SCENES = [...PARTNER, ...FOES];
/** Con tantas maneras de saludarse, la que le habla a toda la mesa necesita un empujón para oírse. */
const louder = (scene) => (scene.id === 'helloTeams' ? { ...scene, weight: 80 } : scene);
export const scenes = withReplies([...teamScenes(SCENES).map(notToMate).map(notToPal).map(louder), ...PAIR_SCENES, ...TESSA_SCENES, ...inTwo(voice.lines)]);

/** Con más cosas que decirse y más respuestas se hablaría más: se exige algo más para abrir la boca y las conversaciones se separan. Quedan tantos globos como antes (node tools/dialogos.js medir 120 parejas). */
const PACE = { ...CADENCE, base: 68, exchange: 100000 };

/** Cómo se conversa (talk/dialogue.js). more: escenas que se suman; voices: el elenco, si no es el de siempre. */
export const pairTalk = ({ more = [], ...how } = {}) => ({ scenes: [...more, ...scenes], memory: new PairsChronicle(), cast: 'parejas', cadence: PACE, ...how });
