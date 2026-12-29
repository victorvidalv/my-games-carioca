# Dónde se agrega cada cosa

Cada tipo de contenido tiene su lugar. Al terminar siempre es lo mismo:

    npm test             # avisa si falta una imagen, un audio o una regla
    npm run sellar       # sube la versión y anota los archivos nuevos: no hay que escribirlos en ninguna lista
    npm run servicio     # dice si además hace falta un Deploy en Easypanel

| Para agregar… | Se escribe en | Y lleva |
|---|---|---|
| **Un rival** en el Torneo, el Tour u Online | `js/people/skins.js`, en `INVITED`: nombre, color y a qué juega (`plays`, uno de los de `js/ai/styles.js`) | Dos imágenes en `img/characters/<modo>`: `<id>.webp` y `<id>-head.webp`. Su voz, en `js/people/voices`. Si se abre jugando, cuánto pide en `js/rewards/guests.js`; en Online, su lugar en `ROAD` (`js/rewards/unlocks.js`) y su id en `LATER` (`js/modes/online/cast.js`) |
| **Un avatar** para quien juega | `js/people/characters.js`, en `AVATARS` | Su imagen en `img/players` |
| **Una frase de un rival** | `js/people/voices`: `base.js` es lo de su oficio, para todos los modos; lo propio de cada modo va en `individual.js`, `parejas-base.js`, `parejas.js`, `torneo.js` o `tour.js` | Nada. Hasta 36 caracteres, que es lo que cabe en el globo. En el Tour, además, se tiene que entender sola, sin conocer al personaje: dice qué pasó en la mesa, y lo propio es el tono. Para leerla en una partida: `node tools/dialogos.js <semilla> <modo> <personajes>` |
| **Un momento nuevo del que hablar** | `js/talk/scenes.js` | Lo que diría cualquiera, en la misma ficha |
| **Una frase de Tessa como coach** | `js/tessa/coach-lines.js`, o `js/tessa/cities.js` si es de una ciudad | Nada: sólo se lee |
| **Una historia para un tour** | `js/tessa/stories`: un archivo como `lista.js`, con su portada, sus quince fechas y su final, y al final de la lista en `index.js` | Se lee, y sus momentos clave se oyen: su audio es `voice/t-<nombre>.m4a`, y el nombre va al final de la línea, `{ voice }`. Una sola idea por historia, y cada momento se entiende solo. Se cuentan en ese orden, una por tour desde el segundo; «Nuestra libreta» recuerda a todas las otras, así que va al final, y cada una deja además un recuerdo en `OLD`, para cuando se acaban; su `id` queda en lo guardado y no se cambia |
| **Lo que Tessa recuerda de una ciudad** | `js/tessa/again-lines.js`, según cómo se salió ahí | Nada: sólo se lee |
| **Una ciudad del Tour** | `js/tessa/listed-cities.js`, y su lugar en la vuelta en `RING` (`js/tessa/routes.js`), con sus trenes y barcos | Su fondo, `img/tour/<id>.webp`, y el anuncio de Luisa, `voice/m-<id>.m4a` |
| **Un traje de Tessa** | `js/tessa/poses.js`, en `LOOKS`, y lo que dice al ponérselo en `OUTFIT` (`js/tessa/coach-lines.js`) | Sus imágenes en `img/league`: `tessa-<traje>-<expresión>.webp` y las nueve `mesa-<traje>-<pose>.webp` |
| **Lo que una carta recuerda del Tour** | `js/letters/tour.js`, siempre al final de su lista | Nada: sólo se lee |
| **Una frase de Tessa como pareja** | `js/tessa/table-lines.js` si conversa de las cartas o de lo que sea; `partner.js`, lo demás | Su audio, `voice/y-<nombre>.m4a`. Para mostrarla antes de grabarla va en `tools/prueba/muestra.js`: sale en la copia de prueba, con un lápiz ✎ |
| **Un sábado de Tessa** | `js/tessa/saturdays.js`, al final | Sus seis audios, `voice/s-<id>-<parte>.m4a`: `ask`, el id de cada respuesta, `tale` y `bye`. Lo demás se lee, también `eve`, lo que dice el viernes |
| **Lo que Tessa dice un martes** | `js/tessa/quiet.js` | Nada: sólo se lee |
| **Una llamada de Tessa** | `js/tessa/trips.js`, al final | Sus cinco audios, `voice/m-<id>-<parte>.m4a`, y dos más si cuenta algo de la ciudad (`side` y `wish`) |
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

En su día se juega una partida y, si se quiere, una sola revancha, con las reglas de siempre. Cada evento es una pieza aparte: todo lo suyo está en su carpeta de `js/week` y en su css, y ninguno usa nada de otro. La más corta, para copiarla, es `js/week/trios`. La del domingo, `js/week/gran`, es distinta: no es una partida sino un torneo entero, y usa el recorrido del modo Torneo (`js/modes/torneo/run.js`) con su propio cuadro (`ui/arena.js`). Su partida a medias se guarda aparte de la de ese modo.

1. En su carpeta:
   - `words.js`: su nombre, cómo se cuenta lo que ha ganado y lo que dice Luisa. Para cambiar una frase basta con esto.
   - `rules.js`: quiénes juegan y qué rondas.
   - `table.js`: su mesa, que parte de la de todos (`js/week/table.js`).
   - `index.js`: da `Table`, `create` y `door`, el dibujo y la explicación de antes de jugar.
   - `ui/icon.js`: su dibujo chico. Lo demás que se vea, también en `ui`.
2. Se anota en tres listas: `EVENTS` (`js/week/events.js`), `MINIS` (`js/week/index.js`) y `DRAWN` (`js/week/ui/icons.js`). El nombre interno queda en lo guardado: después no se cambia.
3. Su día, en `WEEK` (`js/week/calendar.js`), y su css, `css/week-….css`, en `index.html`.
4. La revancha, la historia (`js/week/history.js`), lo guardado y el botón del inicio ya funcionan solos.
5. Se revisa con `node tests/eventos.js`, y se le agrega un momento en `tools/prueba/puerta.js`.

## El control de Xbox

Todo está en `js/control` y `css/control.css`, y sólo `js/main.js` lo llama: sin un control conectado no hace nada. No tiene jugadas propias: marca un lugar de la pantalla y aprieta por la persona los mismos botones que el dedo. Por eso una ventana nueva ya se recorre con la cruceta sin escribir nada, si sus botones son `button`. Hay que tocar algo sólo si:

- la ventana ocupa toda la pantalla: se agrega a las primeras líneas de `css/control.css`, para que deje libre la franja de abajo;
- se cierra con una palabra nueva: va en `BACK`, en `js/control/lugares/menus.js`, y así B la cierra;
- cambian los botones de la mesa o del Solitario: `mesa.js` y `solitario.js`, en esa misma carpeta.

Se revisa con `node tests/control.js`: juega partidas enteras con un control de mentira y abre todas las ventanas del inicio.

## Lo que no se cambia

- Los `id` de personajes, avatares, mazos, canciones, cartas y medallas, ni las claves de los modos: con ellos está guardado lo que cada persona ya ganó.
- El orden de las canciones, de las cartas de Tessa y de los repartos del Solitario: se agrega al final.
- Los archivos de `tests/avances`, `tests/tours` y `tests/salas`: son lo que dejaron guardado las versiones anteriores. Se agregan más, y no se tocan los que hay.
- `js/app/release.js`: el número lo pone `npm run sellar`.
