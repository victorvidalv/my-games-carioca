// Qué hace en pareja cada nivel. Qué tan bien piensa por su cuenta está en js/ai/levels.js; aquí, sólo lo que cambia al jugar de a dos.
// En todos los niveles cubre a su pareja (discard.js): si ella está por cerrar suelta lo que pesa, y si a ella le falta poco no alimenta al rival.
//  saves    cuánto se resiste a botar una carta que podrá agregar a lo que su pareja está por poner en la mesa
//  opens    elige con qué bajarse y dónde agregar mirando qué le sirve a su pareja
//  counts   descuenta las cartas de su pareja de las que todavía le pueden salir
//  skill    lo que cambia de su nivel, según con quién juega:
//    beside   con una persona. Ella le ve las cartas, así que sus descuidos no pueden ser a la vista: nunca rompe lo que ya tiene junto y casi no deja pasar una que le sirve
//    pair     con otra CPU, frente a la persona. Mejora menos: si las dos jugaran sin descuidos, Fácil sería tan difícil como Normal
// Experto no tiene descuidos que corregir. Probado y descartado, porque no gana más: esperar antes de cerrar a que la pareja suelte sus puntos, imaginar cómo sigue la ronda, arriesgar más en Moderna.
// Después de cambiar algo, `node tests/equipos-cpu.js` muestra cuánto gana cada nivel y si siguen ordenados.
export const TEAMWORK = {
  facil: { saves: 0, opens: false, counts: false, skill: { beside: { careful: 1, missTake: .35 }, pair: { careful: .5, missTake: .5 } } },
  normal: { saves: 15, opens: true, counts: false, skill: { beside: { careful: 1, missTake: .08 }, pair: { careful: .5 } } },
  dificil: { saves: 25, opens: true, counts: true, skill: { beside: { mistake: .12, missTake: .05 }, pair: { mistake: .2, missTake: .18 } } },
  experto: { saves: 25, opens: true, counts: true, skill: {} },
};

/** person: juega con una persona. */
export const levelOf = (level, person) => ({ ...TEAMWORK[level], skill: TEAMWORK[level].skill[person ? 'beside' : 'pair'] });
