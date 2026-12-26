# Servicio del Carioca

Guarda en línea el avance de cada persona, con copias anteriores, y dice cómo van todas. Es un proceso de Node sin dependencias, con SQLite en un archivo.

| Archivo | Qué hace |
|---|---|
| `index.js` | Enciende el servicio y lee las variables. |
| `app.js` | HTTP: quién llama, tamaño, origen y a qué módulo va. No conoce los módulos: se le entregan en `index.js`. |
| `entry.js`, `limits.js` | De un código a quién es, con límite de intentos. Sirve para todos los módulos. |
| `players.js` | Las personas. De cada código se guarda sólo la huella. |
| `progress/` | Módulo del avance. `index.js`, qué se puede pedir; `store.js`, cómo se guarda: leer, guardar sin pisar y copias anteriores (las 12 últimas y una por día, 45 días). |
| `jugador.js` | Consola: sumar personas, cambiar códigos, ver copias y volver a una. |

Un módulo es una función que recibe `{ db, clock, players }` y devuelve sus rutas. No usa nada de los otros, así que se agrega, se cambia o se saca en `index.js` sin tocar el resto.

## Variables

| Variable | Para qué | Si no está |
|---|---|---|
| `DOMAIN` | La dirección, sin `https://`. Sólo se usa para mostrar el código completo. | Hay que escribirla a mano |
| `ORIGINS` | Desde qué páginas se juega, separadas por comas. | La página publicada |
| `DATA_DIR` | Carpeta de los datos: el volumen. | `/data` en el contenedor |
| `PORT` | Puerto. | 8080 |
| `TZ` | Hora de las copias. | `America/Santiago` |

## Instalarlo en Easypanel

1. Un servicio de tipo **App**, `my-game-carioca`, en cualquier proyecto (el plan gratis admite tres).
2. **Source → GitHub**: `victorvidalv/my-games-carioca`, rama `main`, Build Path `/`. Es público: no pide clave. Apaga **Commit Status**: si no, cada despliegue queda anotado a la vista en GitHub.
3. **Build → Dockerfile**, con la ruta `server/Dockerfile`.
4. **Environment**: `DOMAIN=$(PRIMARY_DOMAIN)`
5. **Storage → Volume**: nombre `datos`, ruta `/data`. Sin esto, el avance se pierde en cada instalación.
6. **Domains**: el dominio con HTTPS, hacia el puerto `8080` (viene en 80).
7. **Advanced**: sin «Zero Downtime» y con una sola réplica: dos procesos no deben escribir la misma base.
8. **Deploy**. En `https://DOMINIO/salud` tiene que decir `{"ok":true}`.
9. En **Console → Sh**, una vez por persona: `node server/jugador.js nuevo "Nombre"`. El código se muestra una sola vez.

Sin **Auto Deploy** el servicio cambia sólo cuando se aprieta **Deploy**; el juego se publica aparte.

## Consola

    node server/jugador.js nuevo "Nombre"       suma a alguien y muestra su código
    node server/jugador.js codigo "Nombre"      un código nuevo; el anterior deja de servir
    node server/jugador.js lista                quiénes están y cómo van
    node server/jugador.js copias "Nombre"      sus copias anteriores
    node server/jugador.js volver "Nombre" 12   pone de nuevo la copia 12

Al volver a una copia, las estrellas y los logros que ya estén en el equipo se conservan: juntar sólo suma.

## Respaldar

Todo está en el volumen `datos`. Easypanel lo copia en **Storage → Volume Backups**: a mano en el plan gratis, y solo cada cierto tiempo con licencia.

## Probarlo aquí

    docker build -f server/Dockerfile -t carioca-server .
    docker run --rm -p 8080:8080 -e ORIGINS=http://localhost:5173 carioca-server
