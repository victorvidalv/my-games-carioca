# Carioca

Juego de carioca chilena contra 1 a 3 CPU. HTML, CSS y módulos de JavaScript, sin dependencias ni compilación.

    npm start        # http://localhost:5173
    npm test         # reglas, partidas completas simuladas y archivos de la PWA
    npm run torneo   # mide los niveles de CPU entre sí

Para instalarla como app debe servirse por HTTPS (o localhost). Sirve cualquier hosting estático.

| Carpeta | Qué hace |
|---|---|
| `js/engine` | Motor puro: cartas, combinaciones, rondas, puntaje, solucionador y máquina de estados. No conoce la pantalla. |
| `js/ai` | CPU. Sólo recibe `game.view(p)`, así que no puede ver manos ajenas. Los niveles se ajustan en `levels.js`. |
| `js/ui` | Naipe en SVG, mesa, arrastre, menús y animaciones. |
| `js/audio` | Efectos de cartas y cinco temas originales, sintetizados. Las melodías están en `themes.js`. |
| `js/app` | Une todo: turnos, guardado, personajes. |

- Personajes: `js/app/characters.js` e `img/characters`.
- QR del inicio: `img/qr.svg` apunta a https://victorvidalv.github.io/my-games-carioca/. Si cambia la dirección, hay que generarlo de nuevo.
- Rondas y reglas: `js/engine/rules.js`. Puntos por carta: `js/engine/scoring.js`.
- Al agregar un archivo, súmalo a `sw.js` y cambia `VERSION` (una prueba avisa si falta).
# my-games-carioca
