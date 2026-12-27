# Servicio del Carioca

Guarda en línea el avance de cada persona, con copias anteriores, dice cómo van todas y lleva las partidas del multijugador. Es un proceso de Node con SQLite en un archivo. Lo único que instala es `ws`, para las conexiones de la sala.

| Archivo | Qué hace |
|---|---|
| `index.js` | Enciende el servicio y lee las variables. |
| `app.js` | HTTP: tamaño, origen y a qué módulo va. No conoce los módulos: se le entregan en `index.js`. |
| `entry.js`, `limits.js` | El código de sala, con límite de intentos por dirección y entre todas. Sirve para todos los módulos. |
| `database.js` | Abre la base. Cada módulo crea sus tablas. |
| `progress/` | Módulo del avance. `index.js`, qué se puede pedir y los topes; `owners.js`, de quién es cada avance (de su código se guarda sólo la huella, y a la vista sólo el de quien mostró el código de sala); `store.js`, cómo se guarda: leer, guardar sin pisar y copias anteriores (las 12 últimas y una por día, 45 días). |
| `rooms/` | Módulo del juego en línea, por WebSocket en `/rooms`. `socket.js`, la red y sus topes; `hall.js`, la única sala: quién se sienta y cuándo se cierra; `room.js`, la partida, también dos contra dos (las reglas de los equipos están en `js/pairs/teams.js` y cómo juega una CPU con compañero, en `js/pairs/teammate.js`); `talk/`, lo que comentan las CPU; `store.js`, los archivos `sala.json` y `frases.json` de la carpeta de datos, para que un reinicio no corte una partida. |
| `jugador.js` | Consola: ver los avances, volver a una copia, dar un código nuevo a quien perdió el suyo. |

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
8. **Deploy**. En `https://DOMINIO/salud` tiene que decir `{"ok":true}`.
9. La dirección va en `js/app/server.js`.

Sin **Auto Deploy** el servicio cambia sólo cuando se aprieta **Deploy**; el juego se publica aparte.

## Consola

En **Console → Sh**. Cada avance tiene su número, que sale en la lista:

    node server/jugador.js lista         todos: cómo van, cuánto juegan y el código de la familia
    node server/jugador.js copias 3      las copias anteriores del 3
    node server/jugador.js volver 3 12   el 3 vuelve a su copia 12
    node server/jugador.js codigo 3      un código nuevo para el 3, si perdió el suyo
    node server/jugador.js quitar 3      borra el 3, con todas sus copias

Al volver a una copia, las estrellas y los logros que ya estén en el equipo se conservan: juntar sólo suma.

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
