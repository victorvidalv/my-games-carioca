// Enciende el servicio. Se ajusta con variables: DATA_DIR (la carpeta que se respalda), PORT y ORIGINS (desde dónde se juega, separadas por comas).
import { createApp } from './app.js';
import { openDatabase } from './players.js';
import { progress } from './progress/index.js';

const { DATA_DIR = './data', PORT = 8080, ORIGINS = 'https://victorvidalv.github.io' } = process.env;
const db = openDatabase(DATA_DIR);
const { server } = createApp({ db, modules: [progress], origins: ORIGINS.split(',').map((x) => x.trim()), log: console.error });
server.listen(PORT, '0.0.0.0', () => console.log(`Carioca escucha en el puerto ${PORT}`));

const close = () => { server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); };
process.on('SIGTERM', close);
process.on('SIGINT', close);
