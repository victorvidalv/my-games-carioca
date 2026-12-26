// Enciende el servicio. Se ajusta con variables: ROOM_CODE (el código de sala), DATA_DIR (la carpeta que se respalda), PORT y ORIGINS (desde dónde se juega, separadas por comas).
import { createApp } from './app.js';
import { openDatabase } from './database.js';
import { progress } from './progress/index.js';

const { ROOM_CODE = '', DATA_DIR = './data', PORT = 8080, ORIGINS = 'https://victorvidalv.github.io' } = process.env;
const db = openDatabase(DATA_DIR);
const { server } = createApp({ db, code: ROOM_CODE.trim(), modules: [progress], origins: ORIGINS.split(',').map((x) => x.trim()), log: console.error });
if (!ROOM_CODE.trim()) console.error('Falta ROOM_CODE: el avance se guarda igual, pero nadie ve a los demás');
server.listen(PORT, '0.0.0.0', () => console.log(`Carioca escucha en el puerto ${PORT}`));

const close = () => { server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); };
process.on('SIGTERM', close);
process.on('SIGINT', close);
