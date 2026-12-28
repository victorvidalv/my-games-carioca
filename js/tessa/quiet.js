// Lo que Tessa deja dicho en el inicio los días sin evento, donde va el lema: el martes, por su carta; el viernes, que mañana viene (eve, en saturdays.js); y, mientras no se la conoce, una invitación al Tour. Sólo se lee: no tiene voz ni guarda nada.
// Aquí están los textos y cuál toca; cuándo, lo dice js/app/company.js. Cambian cada semana y dan la vuelta.
//   carta  hay una sin abrir, sea de hoy o de antes: por eso no dicen cuándo llegó, y no reprochan
//   nada   ya la leyó, o por ahora las leyó todas: valen para las dos cosas y no prometen otra
//   tour   todavía no termina la primera ciudad, haya partido o no
export const QUIET = {
  carta: { pose: 'dedos', lines: [
    'Hay una carta mía en tu buzón. Ábrela con calma, con algo rico para tomar.',
    'En el buzón hay una carta con una mancha de café. Así sabes que es mía.',
    'Te espera una carta en el buzón. La estampilla quedó chueca, pero llegó.',
    'El cartero y yo ya somos amigos. Te dejamos una carta en el buzón.',
  ] },
  nada: { pose: 'respira', lines: [
    'Hoy dibujé un naipe en la libreta. Me quedó con bigotes, y le quedan bien.',
    'Hoy jugué con una señora sin anteojos. Me ganó igual: dijo que así era más justo.',
    'Hoy barajé al sol y una paloma me miró todo el rato. Creo que quería cortar.',
    'Hoy aprendí a pedir una carta en otro idioma. O pedí una sopa: me trajeron sopa.',
  ] },
  tour: { pose: 'bravo', lines: [
    '¡Hola! Soy Tessa. Juega conmigo la primera ciudad del Tour y te mando mi primera carta.',
    'Soy Tessa, y ando de viaje con un mazo. En el Tour te guardo una silla al lado mío.',
    'Hola, soy Tessa. Termina la primera ciudad del Tour, y desde ahí te escribo y te visito.',
  ] },
};

/** kind: cuál de las tres. day: qué día es, contado de corrido. */
export function quietLine(kind, day) {
  const { pose, lines } = QUIET[kind];
  return { kind, pose, text: lines[Math.floor(day / 7) % lines.length] };
}
