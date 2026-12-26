# Carioca

Juego de carioca chilena contra 1 a 3 CPU. HTML, CSS y módulos de JavaScript, sin dependencias ni compilación.

    npm start        # http://localhost:5173
    npm test         # reglas, partidas completas simuladas y archivos de la PWA
    npm run torneo   # mide los niveles de CPU entre sí y cómo se nota cada estilo

Para instalarla como app debe servirse por HTTPS (o localhost). Sirve cualquier hosting estático.

| Carpeta | Qué hace |
|---|---|
| `js/engine` | Motor puro: cartas, combinaciones, rondas, puntaje, solucionador y máquina de estados. No conoce la pantalla. |
| `js/ai` | CPU. Sólo recibe `game.view(p)`, así que no puede ver manos ajenas. Separada en partes: memoria, lectura de la mesa, robar, bajarse o esperar, agregar y botar. Qué tan bien piensa se ajusta en `levels.js`; a qué juega, en `styles.js`. |
| `js/ui` | Naipe en SVG, mesa, arrastre, menús y animaciones. |
| `js/audio` | Efectos de cartas sintetizados, voz y música. La lista de temas está en `songs.js`; `library.js` los descarga y guarda. |
| `js/talk` | Lo que conversan los rivales, y lo que dice Tessa en el Tour, y cuándo. No conoce la pantalla ni el reloj: se los entregan. |
| `js/app` | Une todo: turnos, guardado, personajes. |

- Personajes: `js/app/characters.js` e `img/characters`. En cada modo los rivales son otras personas: nombres, colores y forma de jugar en `js/app/skins.js`, imágenes en `img/characters/<modo>`. El id es el mismo, y con él el oficio y las estrellas. El Torneo tiene además doce que sólo existen ahí (`INVITED`): quiénes pueden tocar en cada modo lo dice `rosterOf`.
- Estilos: son diez (`js/ai/styles.js`) y cada personaje juega a uno, el de `plays`, que se lee en una palabra al elegir rival. El nivel cambia qué tan bien lo hace, no a qué juega: un rasgo puede traer un valor por nivel. `focus` y `eyes` compensan lo que cuesta cada estilo, para que ninguno sea mejor rival que otro. `npm run torneo` muestra las señales de cada uno, y `tests/styles.test.js` revisa que cada estilo sea quien más hace lo que promete, en los cuatro niveles.
- Rivales por descubrir: en la Clásica y la Copa se parte con seis y los demás se abren con las estrellas de ese modo; en el Torneo y el Tour están todos. Quiénes, en qué orden y cuántas estrellas piden: `js/app/unlocks.js`. Se calcula de las estrellas guardadas, y lo que ya se abrió queda anotado (`js/app/kept.js`), rivales y mazos, para que no se cierre si después se piden más. Lo recién abierto se celebra en `js/ui/prizes.js`, al salir del final de la partida.
- Mazos: nombres y estrellas que pide cada uno en `js/app/decks.js`. Los cuatro especiales son el clásico (`js/ui/deck.js`) con otras figuras, en `img/decks/<mazo>`, y otro reverso, en `js/ui/deck-styles.js`. Si cambia el dibujo de la carta, las figuras se rearman con `node tools/mazos.js <carpeta de ilustraciones>`.
- Voces, generadas con ElevenLabs, en `voice/` (AAC mono): Luisa anuncia rondas, bajadas y viajes (`js/audio/voice.js`) y Tessa exclama en el Tour (`js/audio/tessa.js`). Un audio por frase: si cambia el texto se graba de nuevo, con otro nombre de archivo.
- Música: 35 grabaciones en `music/` (AAC, generadas con ElevenLabs y Sound), siete por estilo. Se guardan en una caché propia, así las versiones nuevas no las vuelven a descargar. Suenan al azar, sin repetir ninguna hasta que pasen todas; el orden lo lleva `js/audio/playlist.js`.
- Frases de los rivales, en `js/talk`. Con cada jugada, `chronicle.js` dice qué pasó y qué se recuerda de la partida (`past.js`, de las anteriores); `scenes.js` tiene los momentos que dan que hablar, con su condición, cuánto interesan, qué diría cualquiera y quién puede contestar; `voices/` tiene lo propio de cada personaje, por oficio (`base.js`) y por modo; `director.js` decide si vale romper el silencio y en qué segundo, y `dialogue.js` los une. `js/app/talker.js` lo conecta con la mesa y con la voz de Luisa.
  - Para agregar una frase, una escena o un personaje se escribe en `scenes.js` o en `voices/`: el motor no se toca. Cada modo tiene su archivo, con la voz de cada rival (`clasica.js`, `torneo.js` para la Copa, `invertido.js` y `viajeros.js` para el Tour y, para el Torneo, `eliminatoria.js` y los que sólo existen en él, `invitados.js`): cada voz parte con una línea que dice cómo habla. La cadencia se ajusta en `CADENCE` (`director.js`).
  - Las pruebas revisan que cada frase sea cierta cuando sale, que no se repita y que no se hable de más, pero no si suena bien: conviene leer partidas completas con `node tools/dialogos.js <semilla> <modo> <personajes>`. `node tools/dialogos.js medir` dice cuánto se habla.
- Rondas y reglas: `js/engine/rules.js`. Puntos por carta y modos: `js/engine/scoring.js`. Por dentro los modos se llaman `clasica`, `torneo` (la Copa), `invertido` (el Tour mundial, que reemplazó a la Copa invertida y conserva sus estrellas) y `eliminatoria` (el Torneo).
- Torneo: 16 jugadores, duelos al mejor de 3 rondas y final al mejor de 5. Los rivales salen al azar, evitando a los que se enfrentaron hace poco. El cuadro y sus sorteos están en `js/engine/tournament.js`, las fases y sus rondas en `STAGES` (`rules.js`), el recorrido completo en `js/app/tournament-run.js` y las pantallas en `js/ui/bracket.js` y `js/ui/duel-end.js`. En vez de rivales, su inicio muestra cinco logros con su avance, y cada uno da una estrella: qué piden y cómo se cuentan está en `js/app/feats.js`, y cómo se ven, en `js/ui/feats.js`.
- Tour mundial: 15 ciudades, 33 jugadores en mesas de a tres y una tabla. En cada fecha se juega una partida de 8 rondas contra dos rivales, y las otras diez mesas se resuelven según la fuerza de cada uno, que se sortea al empezar y no se ajusta a cómo le va a la persona.
  - El calendario, los puntos y la tabla están en `js/engine/league.js`; el recorrido, en `js/app/league-run.js`; lo guardado, en `league-save.js`; las pantallas, en `js/ui/league.js` y `travel.js` (el mapa es `world.js`); los fondos y las imágenes de Tessa, en `img/league`. `node tests/tour.js [tours] [nivel]` mide cuántas fechas hay que ganar para salir campeón.
  - Tessa, la coach: `js/talk/coach.js` decide qué dice; los textos comunes están en `coach-lines.js`, los de cada ciudad en `cities.js`. `memory.js` recuerda lo dicho para no repetirlo, ni de un tour al siguiente. Para agregar una frase se escribe en su lista; si depende de algo, lleva `when`. Lo que los rivales saben de la tabla mientras juegan está en `season.js`.
  - Tessa en la mesa: se asoma sólo mientras juega un rival, a lo más una vez por ronda y cinco por partida. Las ocasiones, con su condición y su probabilidad, están en `js/talk/cheer.js`; dónde aparece, en `js/ui/cheer.js`. Nunca da pistas de cartas.
- **Antes de subir cambios: `npm run sellar`.** Calcula la versión en `sw.js` y sube el número que se ve en el inicio (1.1, 1.2…); así los equipos detectan la actualización. Una prueba avisa si falta, o si un archivo nuevo no está en `FILES`.
- Sin conexión: el juego completo (21 MB) y las canciones (38 MB) quedan guardados tras la primera visita. Si la descarga se corta, sigue donde iba; el inicio dice qué falta y cuándo está listo (`js/app/offline.js`). Las versiones nuevas se buscan al abrir, al volver a la app, al recuperar internet y cada 30 minutos, y se instalan en el inicio, nunca en medio de una partida.
# my-games-carioca
