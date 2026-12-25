const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado o sin espacio */ }
};
/** Cada modo tiene lo suyo aparte. Lo de la clásica conserva el nombre que tenía cuando era la única. */
const keyOf = (name, scoring) => (scoring === 'clasica' ? name : `${name}.${scoring}`);
const gameKey = (scoring) => keyOf('carioca.partida', scoring);
export const loadGame = (scoring) => read(gameKey(scoring), null);
export const saveGame = (scoring, data) => write(gameKey(scoring), data);
export const clearGame = (scoring) => { try { localStorage.removeItem(gameKey(scoring)); } catch { /* idem */ } };
/** Hasta la 1.25 había una sola partida guardada para todos los modos: pasa al suyo. */
export function sortSavedGame(scoringOf) {
  const data = loadGame('clasica'), scoring = scoringOf(data?.state?.scoring);
  if (!data || scoring === 'clasica') return;
  if (!loadGame(scoring)) saveGame(scoring, data);
  if (loadGame(scoring)) clearGame('clasica');
}
export const loadSettings = (defaults) => ({ ...defaults, ...read('carioca.ajustes', {}) });
export const saveSettings = (s) => write('carioca.ajustes', s);
/** Última frase de voz usada en cada ocasión, para no repetirla en la próxima partida. */
export const lastVoice = (key) => read('carioca.voz', {})[key];
export const rememberVoice = (key, file) => write('carioca.voz', { ...read('carioca.voz', {}), [key]: file });
const starsKey = (scoring) => keyOf('carioca.estrellas', scoring);
export const loadStars = (scoring) => read(starsKey(scoring), null);
export const saveStars = (scoring, stars) => write(starsKey(scoring), stars);
/** Rivales y mazos que ya se abrieron (kept.js). */
export const loadKept = () => read('carioca.abiertos', null);
export const saveKept = (kept) => write('carioca.abiertos', kept);
/** Frases que los rivales ya dijeron, de la más antigua a la más reciente. */
export const loadPhrases = () => read('carioca.frases', []);
export const savePhrases = (used) => write('carioca.frases', used);
/** Resultado de las últimas partidas terminadas. */
export const loadHistory = () => read('carioca.historial', []);
export const saveHistory = (games) => write('carioca.historial', games);
