# Prototipo: diálogos que reaccionan

No es parte del juego publicado: nada de `js/` lo usa y no está en `sw.js`.

    node prototipos/dialogos/ver.js 2512     # una partida como guion: lo de hoy y lo propuesto, con el motivo
    node prototipos/dialogos/medir.js        # los dos motores comentan las mismas partidas
    node --test prototipos/dialogos/dialogos.test.js

| Archivo | Qué hace |
|---|---|
| `hechos.js` | La memoria de la partida: quién le dio qué a quién, rachas, promesas, quién quedó a una carta. |
| `escenas.js` | Qué puede dar que hablar y qué diría cualquiera. Son datos. |
| `voces.js` | Cada personaje: cuánto habla, cuánto demora, de qué no se puede callar y sus frases. Son datos. |
| `director.js` | La cadencia: cuándo vale romper el silencio y cuándo ceder la palabra. |
| `motor.js` | Une lo anterior. |
| `partida.js`, `hoy.js`, `medir.js`, `ver.js` | Simulador con los tiempos de la mesa, el motor publicado y las comparaciones. |

El tiempo que demora la persona es un supuesto, no una medición. En `partida.js`, `HUMAN`.
