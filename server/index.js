// Enciende el servicio. Se ajusta con variables: ROOM_CODE (el código de sala, seis cifras), DATA_DIR (la carpeta que se respalda), PORT y ORIGINS (desde dónde se juega, separadas por comas).
import { createApp } from './app.js';
import { openDatabase } from './database.js';
import { progress } from './progress/index.js';
import { openRooms } from './rooms/index.js';
import { about } from './version.js';
import { isCode } from '../js/modes/online/protocol.js';

const { DATA_DIR = './data', PORT = 8080, ORIGINS = 'https://victorvidalv.github.io' } = process.env, code = (process.env.ROOM_CODE ?? '').trim();
const db = openDatabase(DATA_DIR);
const { server, entry } = createApp({ db, code, modules: [progress], about: about(), origins: ORIGINS.split(',').map((x) => x.trim()), log: console.error });
const rooms = openRooms({ server, entry, dir: DATA_DIR });
if (!code) console.error('Falta ROOM_CODE: el avance se guarda igual, pero nadie ve a los demás ni entra a la sala');
else if (!isCode(code)) console.error('ROOM_CODE no tiene seis cifras: con ese código no se puede entrar a la sala');
server.listen(PORT, '0.0.0.0', () => console.log(`Carioca escucha en el puerto ${PORT}`));

const close = () => { rooms.close(); server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); };
process.on('SIGTERM', close);
process.on('SIGINT', close);
