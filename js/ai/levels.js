// Cada nivel es sólo configuración: qué tan bien piensa un rival. A qué juega está en styles.js.
//  mistake     probabilidad de descartar por instinto, sin calcular
//  missMeld    probabilidad de no ver que puede bajarse este turno
//  missLayOff  probabilidad (por turno) de no ver cartas que podía agregar a la mesa
//  missTake    probabilidad de no ver que la carta del pozo lo acerca (la que calza en la mesa y la que lo deja bajarse las ven todos)
//  block       cuánto evita botar cartas útiles para el siguiente
//  caution     cuánto le pesan los puntos que tiene en la mano
//  waits       {cartas que le sobrarían: turnos} que se guarda la jugada mientras nadie se baja
//  outs        calcula cuántas cartas vivas mejoran su mano y cuántos turnos le faltan
//              (y con eso, sus descuidos nunca son botar algo que necesita)
//  memory      cuántas cartas tapadas del pozo recuerda
//  recalls     cuántas cartas recuerda de las que el siguiente tomó, botó y dejó pasar, para deducir qué junta
//  chooses     compara todas las formas de bajarse y elige la que deja la mano más liviana
//  picks       toma del pozo si le ahorra al menos esos turnos, aunque no le complete nada
//  guards      no le regala al siguiente la carta con que puede cerrar
//  reads       mide el peligro de que otro cierre
//  breaks      con ese peligro o más, cambia de plan: rompe su juego para no quedar con tantos puntos
//  chains      encadena cartas al agregar (el 8 y luego el 9) y usa el comodín de puente
//  pace, link, shed, keeps   pesos: demorarse, soltar cartas que combinan, soltar puntos, guardar lo que ya calza
// Después de cambiar algo, `npm run torneo` muestra si los niveles siguen ordenados y si los estilos se notan.
export const LEVELS = {
  facil: { name: 'Fácil', mistake: .5, missMeld: .25, missLayOff: .4, missTake: .65, block: 0, caution: 1, waits: { 6: 1 } },
  normal: { name: 'Normal', mistake: .2, missMeld: 0, missLayOff: .15, missTake: .2, block: .1, caution: 1, waits: { 6: 2, 5: 1 }, guards: true },
  dificil: { name: 'Difícil', mistake: .1, missMeld: 0, missLayOff: 0, missTake: .12, block: .25, caution: 2.5, waits: { 6: 3, 5: 1 },
    outs: true, guards: true, memory: 8, recalls: 5, chooses: true, pace: 3, link: .3, shed: .2 },
  experto: { name: 'Experto', mistake: 0, missMeld: 0, missLayOff: 0, missTake: 0, block: .3, caution: 3, waits: { 6: 4, 5: 2, 4: 1 },
    outs: true, guards: true, memory: Infinity, recalls: Infinity, chooses: true, picks: 1.6, reads: true, breaks: .15, chains: true, pace: 4, link: .3, shed: .2, keeps: 20 },
};
