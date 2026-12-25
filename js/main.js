import { App } from './app/app.js';
import { watchUpdates } from './app/updates.js';
import { toast } from './ui/toast.js';
import { preloadCards } from './ui/deck.js';

const app = new App(document.getElementById('app'));
app.showMenu();

const updates = watchUpdates({ canReload: () => !app.table, say: toast });
app.onMenu = () => updates.apply();

// Instalada como app, pide al navegador que no borre la partida guardada ni los archivos.
if (matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.().catch(() => {});

preloadCards();
