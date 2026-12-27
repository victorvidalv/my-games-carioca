# Servicio del Carioca

Guarda en línea el avance de cada persona, con copias anteriores, dice cómo van todas y lleva las partidas del multijugador. Es un proceso de Node con SQLite en un archivo. Lo único que instala es `ws`, para las conexiones de la sala.

| Archivo | Qué hace |
|---|---|
| `index.js` | Enciende el servicio y lee las variables. |
| `app.js` | HTTP: tamaño, origen y a qué módulo va. No conoce los módulos: se le entregan en `index.js`. |
| `entry.js`, `limits.js` | El código de sala, con límite de intentos por dirección y entre todas. Sirve para todos los módulos. |
| `database.js` | Abre la base. Cada módulo crea sus tablas. |
| `progress/` | Módulo del avance. `index.js`, qué se puede pedir y los topes; `owners.js`, de quién es cada avance (de su código se guarda sólo la huella, y a la vista sólo el de quien mostró el código de sala); `store.js`, cómo se guarda: leer, guardar sin pisar y copias anteriores (las 12 últimas y una por día, 45 días); `journal.js`, el diario de lo que juega la familia, en tablas; `study.js`, qué se saca de él. |
| `rooms/` | Módulo del juego en línea, por WebSocket en `/rooms`. `socket.js`, la red y sus topes; `hall.js`, la única sala: quién se sienta y cuándo se cierra; `room.js`, la partida, también dos contra dos (las reglas de los equipos están en `js/pairs/teams.js` y cómo juega una CPU con compañero, en `js/pairs/ai`); `talk/`, lo que comentan las CPU; `store.js`, los archivos `sala.json` y `frases.json` de la carpeta de datos, para que un reinicio no corte una partida. |
| `version.js` | Qué versión está corriendo, para saber si le falta un Deploy. |
| `jugador.js` | Consola: ver los avances, volver a una copia, dar un código nuevo a quien perdió el suyo. |
| `estudio.js` | Consola: cómo juega cada persona. Sólo mira. |

Un módulo es una función que recibe `{ db, clock, entry }` y devuelve sus rutas; el de la sala, que habla en vivo, se cuelga de `server` y usa `entry`. No usa nada de los otros, así que se agrega, se cambia o se saca en `index.js` sin tocar el resto.

El juego es público, así que cualquiera puede guardar su avance aquí. Por eso hay topes: 300 avances, 40 nuevos por día y 8 por dirección, y 256 KB cada uno. Nadie ve a los demás sin el código de sala.

Quien lo muestra entra a la lista: nombre, avatar, código de su avance, partidas terminadas y fecha de la última. Con ese código se recupera el avance de quien perdió el suyo, así que el de sala se comparte sólo con la familia.

La sala exige ese código en el primer mensaje de cada conexión, y ahí corren los mismos topes de intentos. Quien ya tiene puesto vuelve con el secreto de su equipo, así que agotar los intentos no saca a nadie de una partida.

## Variables

| Variable | Para qué | Si no está |
|---|---|---|
| `ROOM_CODE` | El código de sala, de seis cifras. | El avance se guarda igual, pero nadie ve a los demás y el multijugador queda cerrado |
| `ORIGINS` | Desde qué páginas se juega, separadas por comas. | La página publicada |
| `DATA_DIR` | Carpeta de los datos: el volumen. | `/data` en el contenedor |
| `PORT` | Puerto. | 8080 |
| `TZ` | Hora de las copias. | `America/Santiago` |

## Instalarlo en Easypanel

1. Un servicio de tipo **App**, `my-game-carioca`, en cualquier proyecto (el plan gratis admite tres).
2. **Source → GitHub**: `victorvidalv/my-games-carioca`, rama `main`, Build Path `/`. Es público: no pide clave. Apaga **Commit Status**: si no, cada despliegue queda anotado a la vista en GitHub.
3. **Build → Dockerfile**, con la ruta `server/Dockerfile`.
4. **Environment**: `ROOM_CODE=` y el código de sala.
5. **Storage → Volume**: nombre `datos`, ruta `/data`. Sin esto, el avance se pierde en cada instalación.
6. **Domains**: el dominio con HTTPS, hacia el puerto `8080` (viene en 80).
7. **Advanced**: sin «Zero Downtime» y con una sola réplica: dos procesos no deben escribir la misma base.
8. **Deploy**. En `https://DOMINIO/salud` tiene que decir `"ok":true`, con la versión del juego.
9. La dirección va en `js/save/server.js`.

Sin **Auto Deploy** el servicio cambia sólo cuando se aprieta **Deploy**; el juego se publica aparte.

## ¿Hace falta un Deploy?

    npm run servicio     desde la raíz del repositorio

El servicio usa parte del juego (el motor, la CPU, los diálogos…), así que un cambio en `js/` a veces también es suyo. En `/salud` dice su versión y una huella de todos los archivos que usa; el comando la compara con la de los archivos que hay aquí. Si son iguales no hace falta nada, aunque el juego ya vaya en otra versión. En GitHub, el resumen de cada revisión lo dice solo.

## Consola

En **Console → Sh**. Cada avance tiene su número, que sale en la lista:

    node server/jugador.js lista         todos: cómo van, cuánto juegan y el código de la familia
    node server/jugador.js copias 3      las copias anteriores del 3
    node server/jugador.js volver 3 12   el 3 vuelve a su copia 12
    node server/jugador.js codigo 3      un código nuevo para el 3, si perdió el suyo
    node server/jugador.js quitar 3      borra el 3, con todas sus copias y su diario

Al volver a una copia, las estrellas y los logros que ya estén en el equipo se conservan: juntar sólo suma.

## Estudiar cómo se juega

También en **Console → Sh**. Abre la base sin poder cambiarla y no muestra códigos:

    node server/estudio.js                  cada persona de la familia, y todas juntas
    node server/estudio.js 3 30             sólo la 3, en los últimos 30 días
    node server/estudio.js todos 30         todas, en los últimos 30 días
    node server/estudio.js sql "SELECT …"   cualquier otra pregunta

| Qué dice | Para saber |
|---|---|
| Tiempo, días con juego y ratos | si se juega más o menos que antes, y cuánto dura una sentada |
| Cuándo: parte del día y día de la semana | a qué hora conviene que lleguen las novedades |
| Por modo y por nivel: empezadas, terminadas, ganadas, dejadas y cuánto dura una | qué gusta, qué se abandona, qué nivel quedó fácil o difícil |
| Ronda en que se dejó, y hasta qué fecha del Tour o fase del Torneo se ha llegado | dónde se cansa |
| Rondas que cierra | cuáles cuestan más |
| Con quién juega más, y cuánto le gana | qué personajes gustan |
| Solitario: pistas, deshacer y límites que no alcanzaron | si los límites están justos |
| Premios abiertos, cartas leídas y contestadas, visita de Tessa | si lo de fuera de la mesa interesa |

Las tablas son `games`, `spells` y `notes` (qué es cada columna: `progress/journal.js`). `mode`: `clasica` Individual, `torneo` Parejas, `eliminatoria` Torneo, `invertido` Tour, `calle` Online y `solitario`. `tally`: `clasico` Clásica y `copa` Moderna; en el Solitario, `libre`, `medido` o `reloj`. `rivals` va en orden de turno: en Parejas, el segundo es la pareja. `result`: `won`, `lost`, `left` si se dejó por otra, o vacío si todavía se puede seguir. Las horas están en ms, y `zone` son los minutos que hay que sumar para tener la hora de quien jugaba. Lo de antes de la 1.91 no está: no se anotaba.

Por ejemplo, las partidas de más de 40 minutos: `node server/estudio.js sql "SELECT mode, level, count(*) FROM games WHERE time > 2400000 GROUP BY 1, 2"`.

## Respaldar

Todo está en el volumen `datos`. Easypanel lo copia en **Storage → Volume Backups**: a mano en el plan gratis, y solo cada cierto tiempo con licencia.

## Probarlo aquí

Sin Docker, con Node 22.13 o más nuevo:

    npm ci --prefix server
    ROOM_CODE=000000 ORIGINS=http://localhost:5173 node server/index.js

Con Docker:

    docker build -f server/Dockerfile -t carioca-server .
    docker run --rm -p 8080:8080 -e ORIGINS=http://localhost:5173 -e ROOM_CODE=000000 carioca-server

El juego abierto en `localhost` busca el servicio en el puerto 8080.
