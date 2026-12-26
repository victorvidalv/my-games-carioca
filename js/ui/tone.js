// El paño toma el tono de la ciudad en que se juega. Cambian el matiz y el croma; la claridad de cada color es la de siempre (css/tour.css), así que todo se lee igual en las quince.
let before = null; // el color de la barra del sistema antes de llegar

/** city: la ciudad (talk/cities.js), o null al volver al inicio. */
export function setTone(city) {
  const root = document.documentElement, bar = document.querySelector('meta[name="theme-color"]');
  root.toggleAttribute('data-tone', !!city);
  if (city) {
    const [hue, chroma] = city.tone;
    before ??= bar.content;
    root.style.setProperty('--th', hue);
    root.style.setProperty('--tc', chroma);
    bar.content = `oklch(.317 ${chroma * .6} ${hue})`;
  } else if (before) { bar.content = before; before = null; }
}
