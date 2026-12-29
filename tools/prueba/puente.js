// Lo que la copia de prueba necesita para andar donde se aloja: abre los paquetes de imágenes y voces, y guarda el avance aparte. El juego no se entera.
{
  const { list, save } = PRUEBA, packs = {}, ready = {}, urls = {};
  const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  /** El paquete n, pedido una sola vez; si se corta, se puede pedir de nuevo. */
  const open = (n) => packs[n] ??= fetch(`paquetes/${n}.json`).then((r) => { if (!r.ok) throw new Error(`paquete ${n}: ${r.status}`); return r.json(); })
    .then((pack) => { ready[n] = pack; }).catch((e) => { delete packs[n]; throw e; });
  /** El archivo de la lista que se pide, o null si no es uno de los nuestros. */
  const nameOf = (url) => { const path = String(url).split('?')[0]; return list[path] ? path : Object.hasOwn(list, path.split('/').pop()) ? path.split('/').pop() : list[path.replace(/^(\.\.?\/)+/, '')] ? path.replace(/^(\.\.?\/)+/, '') : null; };
  const blobOf = (name) => new Blob([bytes(ready[list[name][0]][name])], { type: list[name][1] });
  const urlOf = (name) => (ready[list[name][0]] ? urls[name] ??= URL.createObjectURL(blobOf(name)) : null);

  const netFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const name = nameOf(url.url ?? url);
    if (!name) return netFetch(url, options);
    await open(list[name][0]);
    return new Response(blobOf(name));
  };

  // Una imagen se pide por su nombre y se muestra desde el paquete. Quien pregunte por su `src` recibe el nombre.
  const { set, get } = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  const { setAttribute, getAttribute } = Element.prototype, asked = new WeakMap();
  const show = (img, src) => {
    const name = nameOf(src);
    if (!name) { asked.delete(img); set.call(img, src); return; }
    asked.set(img, src);
    const url = urlOf(name);
    if (url) set.call(img, url);
    else open(list[name][0]).then(() => { if (asked.get(img) === src) set.call(img, urlOf(name)); }).catch(() => {});
  };
  Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, get() { return asked.get(this) ?? get.call(this); }, set(src) { show(this, src); } });
  Element.prototype.getAttribute = function (key) { return key === 'src' && asked.has(this) ? asked.get(this) : getAttribute.call(this, key); };
  Element.prototype.setAttribute = function (key, value) {
    if (key === 'src' && this instanceof HTMLImageElement) return show(this, value);
    if (key !== 'style' || !String(value).includes('url(')) return setAttribute.call(this, key, value);
    const later = [];
    setAttribute.call(this, key, String(value).replace(/(--[\w-]+):\s*url\(([^)]+)\)/g, (whole, prop, path) => {
      const name = nameOf(path);
      if (!name) return whole;
      if (!urlOf(name)) later.push([prop, name]);
      return `${prop}:${urlOf(name) ? `url(${urlOf(name)})` : 'none'}`;
    }));
    for (const [prop, name] of later) open(list[name][0]).then(() => this.style.setProperty(prop, `url(${urlOf(name)})`)).catch(() => {});
  };

  // Aquí los formularios pueden estar prohibidos: el botón avisa igual, y cierra la ventana que tenga que cerrar.
  addEventListener('click', (e) => {
    const button = e.target.closest?.('button'), form = button?.form;
    if (!form || button.type !== 'submit' || e.defaultPrevented) return;
    e.preventDefault();
    if (form.dispatchEvent(new SubmitEvent('submit', { cancelable: true, bubbles: true, submitter: button })) && form.method === 'dialog') form.closest('dialog')?.close(button.value);
  });

  // El avance de la prueba: con otro nombre, o en la memoria si aquí no se puede guardar.
  const PRE = 'prueba-tessa.';
  const storeOf = (kind) => { try { const s = globalThis[kind]; s.setItem(`${PRE}x`, '1'); s.removeItem(`${PRE}x`); return s; } catch { return null; } };
  const shelf = (real) => {
    const memory = new Map(), keys = () => (real ? Object.keys(real).filter((k) => k.startsWith(PRE)).map((k) => k.slice(PRE.length)) : [...memory.keys()]);
    return {
      getItem: (k) => (real ? real.getItem(PRE + k) : memory.get(String(k)) ?? null),
      setItem: (k, v) => { if (real) real.setItem(PRE + k, v); else memory.set(String(k), String(v)); },
      removeItem: (k) => { if (real) real.removeItem(PRE + k); else memory.delete(String(k)); },
      clear() { for (const k of keys()) this.removeItem(k); },
      key: (i) => keys()[i] ?? null,
      get length() { return keys().length; },
    };
  };
  for (const kind of ['localStorage', 'sessionStorage']) { const value = shelf(storeOf(kind)); Object.defineProperty(globalThis, kind, { configurable: true, value }); }
  const fill = () => { for (const [k, v] of Object.entries(save)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); };
  if (!localStorage.length) fill();

  PRUEBA.reset = () => { localStorage.clear(); fill(); };
  /** Lo que habla Tessa, que viene en los primeros paquetes. Si la conexión no da, se entra igual. */
  PRUEBA.voices = () => Promise.race([Promise.all([...new Set(Object.keys(list).filter((x) => /^voice\/[yms]-/.test(x)).map((x) => list[x][0]))].map(open)), new Promise((ok) => setTimeout(ok, 25000))]).catch(() => {});
  /** Trae el resto de a uno, para que nada llegue tarde. */
  PRUEBA.load = async () => { for (let n = 0; n < PRUEBA.packs; n++) await open(n).catch(() => {}); };
}
