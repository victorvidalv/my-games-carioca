// Generador pseudoaleatorio con semilla (mulberry32). El estado es un entero,
// así una partida guardada se reanuda exactamente igual.
export function nextRandom(state) {
  const s = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { state: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function createRng(seed) {
  let state = seed | 0;
  const rng = () => {
    const r = nextRandom(state);
    state = r.state;
    return r.value;
  };
  rng.getState = () => state;
  return rng;
}

export function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Una semilla al azar, para empezar una partida. */
export const newSeed = () => crypto.getRandomValues(new Int32Array(1))[0];
