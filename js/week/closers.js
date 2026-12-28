// Quién cerró cada ronda ya jugada: el puesto, o null si no cerró nadie. En Clásica, quien cierra queda en cero.
export const closers = (scores) => scores.map((row) => { const p = row.indexOf(0); return p < 0 ? null : p; });
