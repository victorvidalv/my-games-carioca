import { App } from './app/app.js';
import { watchUpdates } from './app/updates.js';
import { keepSongs } from './audio/library.js';
import { toast } from './ui/toast.js';

const app = new App(document.getElementById('app'));
app.showMenu();

const updates = watchUpdates({ canReload: () => !app.table && !app.celebrating, say: toast });
app.onMenu = () => updates.apply();

// Instalada como app, pide al navegador que no borre la partida guardada ni los archivos.
if (matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.().catch(() => {});

// La música se guarda de fondo, sin apurar la partida al abrir.
setTimeout(keepSongs, 4000);
addEventListener('online', keepSongs);
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepSongs(); });
