// Personalidad de cada personaje: hacia dónde se inclina cuando varias jugadas son razonables.
// No lo hace jugar mejor ni peor; de eso se encarga su nivel (levels.js).
//  caution    cuánto le pesan los puntos que tiene en la mano (menos de 1 = arriesga)
//  block      cuánto evita botar lo que le sirve al siguiente
//  waits      turnos de más (o de menos) que se guarda la jugada mientras nadie se baja
//  waitsFrom  se la guarda también cuando le sobrarían al menos estas cartas
//  curious    toma del pozo cartas que combinan aunque no lo acerquen todavía
//  nerve      cuánto peligro aguanta antes de romper su juego para soltar puntos
export const PLAIN = { caution: 1, block: 1, waits: 0, waitsFrom: 9, curious: 0, nerve: 1 };
export const STYLES = {
  vincent: { block: 4 },                                       // el detective: anota lo que juntas y no te lo da
  scarlett: { caution: .35, nerve: 9 },                        // se la juega: guarda figuras y no se asusta
  winston: { waits: 3, waitsFrom: 3 },                         // paciente: se guarda la jugada y baja cuando otro abre
  ruby: { waits: -9, block: 0, caution: 1.5, curious: .5 },    // impulsiva: se baja apenas puede
  charlie: { curious: 1, block: .5 },                          // curioso: se tienta con el pozo
  vivian: { caution: 4, nerve: .5 },                           // calculadora: suelta puntos y cambia de plan a tiempo
};
export const getStyle = (id) => ({ ...PLAIN, ...STYLES[id] });
