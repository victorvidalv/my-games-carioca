# Dónde se agrega cada cosa

Cada tipo de contenido tiene su lugar. Al terminar siempre es lo mismo:

    npm test             # avisa si falta una imagen, un audio o una regla
    npm run sellar       # sube la versión y anota los archivos nuevos: no hay que escribirlos en ninguna lista
    npm run servicio     # dice si además hace falta un Deploy en Easypanel

| Para agregar… | Se escribe en | Y lleva |
|---|---|---|
| **Un rival** en el Torneo, el Tour u Online | `js/people/skins.js`, en `INVITED`: nombre, color y a qué juega (`plays`, uno de los de `js/ai/styles.js`) | Dos imágenes en `img/characters/<modo>`: `<id>.webp` y `<id>-head.webp`. Su voz, en `js/people/voices`. Si se abre jugando, cuánto pide en `js/rewards/guests.js`; en Online, su lugar en `ROAD` (`js/rewards/unlocks.js`) y su id en `LATER` (`js/modes/online/cast.js`) |
| **Un avatar** para quien juega | `js/people/characters.js`, en `AVATARS` | Su imagen en `img/players` |
| **Una frase de un rival** | `js/people/voices`: `base.js` es lo de su oficio, para todos los modos; lo propio de cada modo va en `individual.js`, `parejas-base.js`, `parejas.js`, `torneo.js` o `tour.js` | Nada. Hasta 36 caracteres. Para leerla en una partida: `node tools/dialogos.js <semilla> <modo> <personajes>` |
| **Un momento nuevo del que hablar** | `js/talk/scenes.js` | Lo que diría cualquiera, en la misma ficha |
| **Una frase de Tessa como coach** | `js/tessa/coach-lines.js`, o `js/tessa/cities.js` si es de una ciudad | Nada: sólo se lee |
| **Una frase de Tessa como pareja** | `js/tessa/partner.js` | Su audio, `voice/y-<nombre>.m4a` |
| **Un sábado de Tessa** | `js/tessa/saturdays.js`, al final | Nada: `npm test` avisa si le falta algo |
| **Una llamada de Tessa** | `js/tessa/trips.js`, al final | Sus cinco audios, `voice/m-<id>-<parte>.m4a`; sin ellos se lee |
| **Una carta de Tessa** | `js/letters/story.js`, al final | Su postal, `img/letters/<id>.webp` |
| **Una frase de Luisa** | `js/audio/voice.js`; si es de un solo modo, el `voice.js` de su carpeta en `js/modes` | Su audio en `voice`, con el número que se le puso |
| **Una canción** | `js/audio/songs.js`, en `THEMES`. Se abre después de todas las demás | `music/<id>.m4a`. La duración y el peso los escribe `npm run sellar` |
| **Un mazo** | `js/rewards/decks.js`: nombre y estrellas. Su reverso, en `js/ui/deck-styles.js` | Las figuras, en `img/decks/<mazo>`: las arma `tools/mazos.js` |
| **Una medalla** | `js/rewards/medals.js`, en `CHALLENGES` | Su ícono, si es nuevo, en `js/ui/icons.js` |
| **Repartos del Solitario** | Los escribe `tools/solitarios.js`, siempre al final | Nada |
| **Algo nuevo que guardar** | `js/save/parts.js`: su ficha (cómo se revisa y cómo se junta entre dos equipos), y sus dos funciones, leer y guardar, en `js/save/storage.js` | Al publicar, un avance de esa versión en `tests/avances` |

## Un modo nuevo

1. Su nombre, en `js/engine/names.js`. Esa clave queda en lo guardado: después no se cambia.
2. Su carpeta en `js/modes`, con un `index.js` y, si las tiene, sus pantallas en `ui`. No usa nada de los otros modos.
   - Si se juega con la mesa de Carioca, sus reglas van en `SCORING` (`js/engine/scoring.js`) y se anota en `js/modes/index.js`. El más corto, para copiarlo, es `js/modes/individual/index.js`.
   - Si es otro juego, como el Solitario, se le entrega a la app en `js/main.js`.
3. Su color de mesa: en `css`, y el mismo en `js/app/dress.js`. El reverso de las cartas, en `js/ui/deck.js`.
4. Sus rivales, si son otras personas: `js/people/skins.js` y su archivo en `js/people/voices`.

## Un evento de la semana

Se juegan una sola vez en su día, con las reglas de siempre, y todo lo suyo vive en `js/week` y `css/week.css`.

1. Su día, en `WEEK` (`js/week/calendar.js`), y su nombre, en `EVENTS` (`js/week/events.js`) con `mini: true`. El nombre interno queda en lo guardado: después no se cambia.
2. Su carpeta en `js/week`, con un `index.js` que da `Table`, `pick`, `create` y `door`. La más corta, para copiarla, es `js/week/remontada`. Se anota en `MINIS` (`js/week/index.js`).
3. Su dibujo, en `js/week/ui/icons.js`.
4. Se revisa con `node tests/eventos.js`, y se le agrega un momento en `tools/prueba/puerta.js`.

## Lo que no se cambia

- Los `id` de personajes, avatares, mazos, canciones, cartas y medallas, ni las claves de los modos: con ellos está guardado lo que cada persona ya ganó.
- El orden de las canciones, de las cartas de Tessa y de los repartos del Solitario: se agrega al final.
- Los archivos de `tests/avances` y `tests/salas`: son lo que dejaron guardado las versiones anteriores. Se agregan más, y no se tocan los que hay.
- `js/app/release.js`: el número lo pone `npm run sellar`.
