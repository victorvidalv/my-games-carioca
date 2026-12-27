// Lo que dice Luisa en el Solitario, y sólo aquí: poco, corto y nunca dos veces seguidas lo mismo. Se lee en la barra de abajo mientras suena.
// Los audios son voice/s*.m4a: si cambia un texto se graba de nuevo, con otro número. RECORDED: si ya están grabados; mientras no, sólo se leen.
export const RECORDED = false;
const LINES = {
  libre: { 1: 'Tú, las cartas y todo el tiempo del mundo.', 2: 'Un solitario, con calma.', 3: 'Baraja lista. Cuando quieras.' },
  medido: { 4: 'Pocos movimientos. Piensa cada uno.', 5: 'Aquí cada movimiento cuenta.' },
  reloj: { 6: '¡El reloj espera tu primera carta!', 7: 'Contra el tiempo. ¡Respira y juega!' },
  experto: { 8: 'Este reparto es bravo. Sin apuro.', 9: 'Nivel experto. Mira bien antes de mover.' },
  sigue: { 10: 'Aquí quedamos. Es tu turno.', 11: 'Te estaba esperando. Seguimos.' },
  pocos: { 14: 'Te quedan diez movimientos.' },
  minuto: { 15: '¡Último minuto!' },
  gana: { 16: '¡Las cuatro casas, completas!', 17: '¡Lo sacaste! Qué lindo final.', 18: '¡Solitario resuelto! Muy bien jugado.', 19: '¡Del as al rey! Perfecto.' },
  record: { 20: '¡Nuevo récord! Te superaste.', 21: '¡Tu mejor marca!' },
  reto: { 22: '¡Y con el reto cumplido!' },
  pierde: { 23: 'Se acabó. ¡Pero estuviste cerca!', 24: 'Por esta vez no fue. ¿Otra?' },
  trabado: { 25: 'Por aquí no se llega. Volvamos un poco.' },
};
export const OCCASIONS = Object.keys(LINES);
export const linesOf = (occasion) => Object.entries(LINES[occasion]).map(([n, text]) => ({ text, file: `voice/s${n}.m4a` }));
