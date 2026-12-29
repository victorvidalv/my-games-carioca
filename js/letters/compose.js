// Arma una carta: el saludo con el nombre, lo que Tessa contesta a la respuesta anterior, la historia y el recuerdo del Tour. No conoce la pantalla.
import { LETTERS, RECALL } from './story.js';
import { tourNote } from './tour.js';

/** Pone el nombre. Sin nombre, la frase se cierra como si no lo llevara: «Ayer, {tu}.» queda «Ayer.» */
export const named = (text, name) => (name ? text.replaceAll('{tu}', name)
  : text.replace(/,? \{tu\}(?=[.,:;!?])/g, '').replace(/\{tu\}, ([¿¡]?)(.)/g, (_, mark, c) => mark + c.toUpperCase()));

/** Lo que se lee: { hello, back: su reacción o '', story: [párrafos], recall: el recuerdo o '', after: lo que agrega al tiro si se le contestó la última carta, also: quiénes firman con ella, o '' }. read: lo guardado (engine.js); cityOf(id) y nameOf(id): el nombre de una ciudad y de un rival del Tour. day: el día en que llega la siguiente, que Tessa nombra al final. */
export function compose(i, read, name, cityOf, day, nameOf) {
  const letter = LETTERS[i], own = read[i] ?? {}, say = (text) => named(text, name), replyTo = (n) => LETTERS[n].replies.find((r) => r.id === read[n]?.reply)?.back;
  const { kind, city, n } = own.recall ?? {}, lines = Object.hasOwn(RECALL, kind) ? RECALL[kind] : null, where = city ? cityOf(city) : '';
  return {
    hello: name ? `Querida ${name}:` : 'Querida amiga:',
    back: i ? say(replyTo(i - 1) ?? LETTERS[i - 1].silence) : '',
    story: letter.text.map((x) => say(x).replace('{dia}', day)),
    recall: own.recall?.after ? tourNote(own.recall, say, cityOf, nameOf) : lines && (where || !city) ? say(lines[i % lines.length]).replace('{ciudad}', where).replace('{n}', { 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco' }[n] ?? String(n)) : '',
    after: i === LETTERS.length - 1 && replyTo(i) ? `P. D.: ${say(replyTo(i))}` : '',
    also: letter.with ? `y ${letter.with}` : '',
  };
}

/** Cuándo pasa por la ciudad de quien lee, en pocas palabras. days: en cuántos días, 0 si es hoy; null si no se sabe. */
export const visitLine = (days) => (days === null ? '' : days > 1 ? `En ${days} días paso por tu ciudad.` : days ? '¡Mañana paso por tu ciudad!' : '¡Hoy estoy en tu ciudad!');
