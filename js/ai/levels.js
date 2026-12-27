// Cada nivel es sólo configuración: qué tan bien piensa un rival. A qué juega está en styles.js.
// Lo que está a la vista de todos no se le pasa a ninguno: bajarse, agregar a la mesa, tomar lo que calza y no regalar el cierre.
// Los niveles bajos fallan donde no se ve: armando la mano.
//  mistake     probabilidad de descartar por instinto, sin calcular
//  wild        entre cuántas de las cartas más sueltas elige al botar por instinto: con muchas, a veces rompe un par
//  missTake    probabilidad de no ver que la carta del pozo lo acerca (la que calza en la mesa y la que lo deja bajarse las ven todos)
//  block       cuánto evita botar cartas útiles para el siguiente
//  caution     cuánto le pesan los puntos que tiene en la mano
//  waits       {cartas que le sobrarían: turnos} que se guarda la jugada mientras nadie se baja
//  outs        calcula cuántas cartas vivas mejoran su mano y cuántos turnos le faltan
//              (y con eso, sus descuidos nunca son botar algo que necesita)
//  careful     qué parte de sus descuidos nunca son botar algo que necesita, si no calcula (1 = todos). Ningún nivel lo trae: se ajusta desde afuera
//  memory      cuántas cartas tapadas del pozo recuerda
//  recalls     cuántas cartas recuerda de las que el siguiente tomó, botó y dejó pasar, para deducir qué junta
//  chooses     compara todas las formas de bajarse y elige la que deja la mano más liviana
//  picks       toma del pozo si le ahorra al menos esos turnos, aunque no le complete nada
//  duel        lo que cambia en un duelo del torneo. De a dos las rondas son largas y los descuidos se recuperan, así que pesan más para que se note el nivel;
//              y como ahí los puntos no cuentan, Experto juega sólo a ganar la ronda
//  reads       mide el peligro de que otro cierre
//  breaks      con ese peligro o más, cambia de plan: rompe su juego para no quedar con tantos puntos
//  chains      encadena cartas al agregar (el 8 y luego el 9) y usa el comodín de puente
//  pace, link, shed, keeps   pesos: demorarse, soltar cartas que combinan, soltar puntos, guardar lo que ya calza
// Después de cambiar algo, `npm run torneo` muestra si los niveles siguen ordenados y si los estilos se notan.
export const LEVELS = {
  facil: { name: 'Fácil', mistake: .42, wild: 8, missTake: .62, block: .1, caution: 1, waits: { 6: 1 },
    duel: { mistake: .7, wild: 13, missTake: .7 } },
  normal: { name: 'Normal', mistake: .2, wild: 7, missTake: .2, block: .25, caution: 1, waits: { 6: 2, 5: 1 },
    duel: { mistake: .3, wild: 13, missTake: .3 } },
  dificil: { name: 'Difícil', mistake: .25, wild: 9, missTake: .25, block: .35, caution: 2.5, waits: { 6: 3, 5: 1 },
    outs: true, memory: 8, recalls: 5, chooses: true, pace: 3, link: .3, shed: .2,
    duel: { mistake: .35, wild: 13, missTake: .35 } },
  experto: { name: 'Experto', mistake: 0, wild: 5, missTake: 0, block: .4, caution: 3, waits: { 6: 4, 5: 2, 4: 1 },
    outs: true, memory: Infinity, recalls: Infinity, chooses: true, picks: 1.6, reads: true, breaks: .15, chains: true, pace: 4, link: .3, shed: .2, keeps: 20,
    duel: { caution: 0 } },
};
