const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado o sin espacio */ }
};
export const loadGame = () => read('carioca.partida', null);
export const saveGame = (data) => write('carioca.partida', data);
export const clearGame = () => { try { localStorage.removeItem('carioca.partida'); } catch { /* idem */ } };
export const loadSettings = (defaults) => ({ ...defaults, ...read('carioca.ajustes', {}) });
export const saveSettings = (s) => write('carioca.ajustes', s);
/** Última frase de voz usada en cada ocasión, para no repetirla en la próxima partida. */
export const lastVoice = (key) => read('carioca.voz', {})[key];
export const rememberVoice = (key, file) => write('carioca.voz', { ...read('carioca.voz', {}), [key]: file });
/** Las de la clásica conservan el nombre que tenían cuando era la única. */
const starsKey = (scoring) => (scoring === 'clasica' ? 'carioca.estrellas' : `carioca.estrellas.${scoring}`);
export const loadStars = (scoring) => read(starsKey(scoring), null);
export const saveStars = (scoring, stars) => write(starsKey(scoring), stars);
/** Frases que los rivales ya dijeron, de la más antigua a la más reciente. */
export const loadPhrases = () => read('carioca.frases', []);
export const savePhrases = (used) => write('carioca.frases', used);
/** Resultado de las últimas partidas terminadas. */
export const loadHistory = () => read('carioca.historial', []);
export const saveHistory = (games) => write('carioca.historial', games);
