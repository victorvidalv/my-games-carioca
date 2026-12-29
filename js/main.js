import { App } from './app/app.js';
import { watchUpdates } from './app/updates.js';
import { Cloud } from './save/cloud.js';
import { SERVER } from './save/server.js';
import { followInstall, gameSaved } from './app/offline.js';
import { tryReplaced } from './save/storage.js';
import { Multi } from './modes/online/index.js';
import { Solitario } from './modes/solitario/index.js';
import { followControl } from './control/index.js';
import { keepSongs } from './audio/library.js';
import { toast } from './ui/toast.js';

import { play } from './audio/index.js';

// Captura antes de que el botón cierre el diálogo o cambie la pantalla.
document.addEventListener('click', (event) => {
  const button = event.target.closest('button:enabled');
  if (!button?.closest('.menu, dialog') || button.closest('.round-btn')) return;
  play(button.matches('.deck-tile, .rivals button, .solid') ? 'choose' : 'menu');
}, true);
document.addEventListener('change', (event) => {
  if (event.target.matches('input[type=radio]:checked')) play('choose');
}, true);

const CAUGHT_UP = 'carioca.al-dia'; // se avisa después de volver a cargar
// En el inicio y sin nada abierto se puede volver a cargar sin molestar.
const idle = () => !app.table && !app.celebrating && !document.querySelector('dialog[open]');
const cloud = new Cloud({ server: SERVER, canChange: idle, onChange: () => { sessionStorage.setItem(CAUGHT_UP, '1'); location.reload(); } });

let app;
tryReplaced(() => { app = new App(document.getElementById('app'), cloud, [new Solitario(), new Multi()]); app.showMenu(); }, () => location.reload());
if (sessionStorage.getItem(CAUGHT_UP)) { sessionStorage.removeItem(CAUGHT_UP); toast('Tu avance está al día'); }

const updates = watchUpdates({ canReload: () => !app.table && !app.celebrating, say: toast });
app.onMenu = () => { updates.apply(); cloud.sync(); };
cloud.follow();

// Instalada como app, pide al navegador que no borre la partida guardada ni los archivos.
if (matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.().catch(() => {});

// La música se guarda de fondo y después del juego, para no quitarle la red a lo que hace falta para jugar.
const saveMusic = () => { if (gameSaved()) keepSongs(); };
addEventListener('online', saveMusic);
document.addEventListener('visibilitychange', () => { if (!document.hidden) saveMusic(); });
followInstall({ saved: () => setTimeout(saveMusic, 4000), retry: () => { updates.retry(); saveMusic(); } });

// Un control de Xbox, si se conecta uno: aprieta los mismos botones que el dedo.
followControl();
