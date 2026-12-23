import { App } from './app/app.js';

new App(document.getElementById('app')).showMenu();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
