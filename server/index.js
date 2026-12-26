// Enciende el servicio. Se ajusta con variables: DATA_DIR (la carpeta que se respalda), PORT, ORIGINS (desde dónde se juega, separadas por comas) y
// ROOM_CODE (el código de la sala del multijugador, seis cifras; sin él la sala queda cerrada).
import { createApp } from './app.js';
import { Entry } from './entry.js';
import { openDatabase } from './players.js';
import { progress } from './progress/index.js';
import { openRooms } from './rooms/index.js';

const { DATA_DIR = './data', PORT = 8080, ROOM_CODE, ORIGINS = 'https://victorvidalv.github.io' } = process.env;
const db = openDatabase(DATA_DIR);
const { server, entry } = createApp({ db, modules: [progress], origins: ORIGINS.split(',').map((x) => x.trim()), log: console.error });
const rooms = openRooms({ server, code: ROOM_CODE, dir: DATA_DIR, allows: (origin) => entry.allows(origin), from: Entry.from });
if (!rooms) console.log('Multijugador cerrado: falta ROOM_CODE, de seis cifras');
server.listen(PORT, '0.0.0.0', () => console.log(`Carioca escucha en el puerto ${PORT}`));

const close = () => { rooms?.close(); server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); };
process.on('SIGTERM', close);
process.on('SIGINT', close);
