// Cada nivel es sólo configuración; la lógica vive en cpu.js.
//  mistake     probabilidad de descartar por instinto, sin calcular
//  missMeld    probabilidad de no ver que puede bajarse este turno
//  missLayOff  probabilidad (por turno) de no ver cartas que podía agregar a la mesa
//  missTake    probabilidad de no ver que la carta del pozo le sirve
//  outs        cuenta cuántas cartas vivas mejoran su mano
//  memory      cuántas jugadas recientes del pozo recuerda
//  table       cuánto guarda cartas que ya calzan en la mesa
//  danger      cuánto evita botar cartas útiles para los demás
//  chooses     compara todas las formas de bajarse y elige la que deja la mano más liviana
//  patience    a veces se guarda la jugada mientras nadie se baja: con entre min y max
//              cartas sobrantes, hasta `turns` turnos por ronda
// Después de cambiar algo, `npm run torneo` muestra si los niveles siguen ordenados.
export const LEVELS = {
  facil:   { name: 'Fácil',   mistake: 0.35, missMeld: 0.2, missLayOff: 0.4,  missTake: 0.45, outs: false, memory: 0,        table: 0,  danger: 0 },
  normal:  { name: 'Normal',  mistake: 0.16, missMeld: 0,   missLayOff: 0.15, missTake: 0.15, outs: false, memory: 0,        table: 0,  danger: 0 },
  dificil: { name: 'Difícil', mistake: 0.05, missMeld: 0,   missLayOff: 0.08, missTake: 0.08, outs: true,  memory: 8,        table: 0,  danger: 0, chooses: true, patience: { min: 1, max: 1, turns: 2 } },
  experto: { name: 'Experto', mistake: 0,    missMeld: 0,   missLayOff: 0,    missTake: 0,    outs: true,  memory: Infinity, table: 40, danger: 0.2, chooses: true, patience: { min: 4, max: 9, turns: 1 } },
};
