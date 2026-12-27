// El código de un avance: lo inventa el juego, y con él se sigue en otro equipo. Ocho letras y números, K7M2-P9XD: corto para dictarlo, y uno entre un billón.
// Lo usan el juego y el servicio.
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // sin I, L, O ni U, que se confunden al copiar
const SIZE = 8;

export const newCode = () => [...crypto.getRandomValues(new Uint8Array(SIZE))].map((b) => LETTERS[b % LETTERS.length]).join('');
/** Lo que alguien escribió, con guiones, espacios o minúsculas. null si no puede ser un código. */
export function readCode(text) {
  const code = String(text ?? '').toUpperCase().replace(/[\s\p{Pd}_.]/gu, '').replaceAll('O', '0').replace(/[IL]/g, '1');
  return code.length === SIZE && [...code].every((c) => LETTERS.includes(c)) ? code : null;
}
/** Para mostrarlo: K7M2-P9XD. */
export const showCode = (code) => code.replace(/(.{4})(?=.)/g, '$1-');
