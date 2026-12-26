# Servicio del Carioca

Guarda en línea el avance de cada persona, con copias anteriores, y dice cómo van todas. Es un proceso de Node sin dependencias, con SQLite en un archivo.

| Archivo | Qué hace |
|---|---|
| `index.js` | Enciende el servicio y lee las variables. |
| `app.js` | HTTP: tamaño, origen y a qué módulo va. No conoce los módulos: se le entregan en `index.js`. |
| `entry.js`, `limits.js` | El código de sala, con límite de intentos por dirección y entre todas. Sirve para todos los módulos. |
| `database.js` | Abre la base. Cada módulo crea sus tablas. |
| `progress/` | Módulo del avance. `index.js`, qué se puede pedir y los topes; `owners.js`, de quién es cada avance (de su código se guarda sólo la huella); `store.js`, cómo se guarda: leer, guardar sin pisar y copias anteriores (las 12 últimas y una por día, 45 días). |
| `jugador.js` | Consola: ver los avances, volver a una copia, dar un código nuevo a quien perdió el suyo. |

Un módulo es una función que recibe `{ db, clock, entry }` y devuelve sus rutas. No usa nada de los otros, así que se agrega, se cambia o se saca en `index.js` sin tocar el resto.

El juego es público, así que cualquiera puede guardar su avance aquí. Por eso hay topes: 300 avances, 40 nuevos por día y 8 por dirección, y 256 KB cada uno. Nadie ve a los demás sin el código de sala.

## Variables

| Variable | Para qué | Si no está |
|---|---|---|
| `ROOM_CODE` | El código de sala. | El avance se guarda igual, pero nadie ve a los demás |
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

    node server/jugador.js lista         todos, y cómo van
    node server/jugador.js copias 3      las copias anteriores del 3
    node server/jugador.js volver 3 12   el 3 vuelve a su copia 12
    node server/jugador.js codigo 3      un código nuevo para el 3, si perdió el suyo
    node server/jugador.js quitar 3      borra el 3, con todas sus copias

Al volver a una copia, las estrellas y los logros que ya estén en el equipo se conservan: juntar sólo suma.

## Respaldar

Todo está en el volumen `datos`. Easypanel lo copia en **Storage → Volume Backups**: a mano en el plan gratis, y solo cada cierto tiempo con licencia.

## Probarlo aquí

    docker build -f server/Dockerfile -t carioca-server .
    docker run --rm -p 8080:8080 -e ORIGINS=http://localhost:5173 -e ROOM_CODE=000000 carioca-server

El juego abierto en `localhost` busca el servicio en el puerto 8080.
