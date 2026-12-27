// ¿Al servicio en línea le falta un Deploy? Compara lo que está corriendo con lo que hay aquí:  npm run servicio
// Sólo pregunta; el Deploy se hace en Easypanel (server/README.md).
import { SERVER } from '../js/save/server.js';
import { about } from '../server/version.js';

const here = about();
let live;
try {
  const res = await fetch(`${SERVER}/salud`, { signal: AbortSignal.timeout(15000) });
  live = await res.json();
  if (!live.ok) throw new Error(`contestó ${res.status}`);
} catch (error) {
  console.error(`No se pudo preguntar al servicio: ${error.cause?.message ?? error.message}`);
  process.exit(1);
}
if (live.huella === here.huella) console.log(`No hace falta Deploy: el servicio está al día (se armó con la ${live.version}).`);
else console.log(`Hace falta Deploy: cambió algo que usa el servicio. Está corriendo ${live.version ? `la ${live.version}` : 'una versión anterior a la 1.93'} y aquí está la ${here.version}.`);
