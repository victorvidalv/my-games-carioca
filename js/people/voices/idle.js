// Una charla de relleno: sólo con la mesa en silencio hace rato, nunca en el turno de la persona, y una por partida.
export const IDLE = { family: 'chat', familyMax: 1, max: 1, weight: 42, when: { on: 'turn', actor: 'other', crowd: true } };
