// Íconos de línea, 24×24, heredan el color del texto.
const PATHS = {
  idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z"/>',
  swap: '<path d="M8 7L3 12l5 5M16 7l5 5-5 5M3 12h18"/>',
  up: '<path d="M12 19V6M6 11.500l6-6 6 6"/>',
  back: '<path d="M9 7l-5 5 5 5M4 12h10a6 6 0 0 1 6 6"/>',
  drop: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  scores: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  play: '<path fill="currentColor" d="M8 5l11 7-11 7Z"/>',
  pause: '<path stroke-width="3.500" d="M8.500 6v12M15.500 6v12"/>',
  previous: '<path fill="currentColor" d="M18.500 6v12L9 12Z"/><path d="M5.500 6v12"/>',
  next: '<path fill="currentColor" d="M5.500 6v12L15 12Z"/><path d="M18.500 6v12"/>',
  quiet: '<path d="M5 9.500h3.500L13 5.500v13l-4.500-4H5ZM16.500 10a3 3 0 0 1 0 4"/>',
  loud: '<path d="M3 9.500h3.500L11 5.500v13l-4.500-4H3ZM14.500 9.500a3.500 3.500 0 0 1 0 5M17.300 7a7 7 0 0 1 0 10"/>',
  mute: '<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4ZM16 9.500l5 5M21 9.500l-5 5"/>',
  star: '<path fill="currentColor" d="M12 3l2.700 5.700 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.800Z"/>',
  crown: '<path d="M4 18h16M4.500 15L3 7l5 3.500L12 4l4 6.500L21 7l-1.500 8Z"/>',
  cup: '<path d="M7 4h10v5.500a5 5 0 0 1-10 0ZM7 5.500H3.500v1.500A3.500 3.500 0 0 0 7 10.500M17 5.500h3.500v1.500a3.500 3.500 0 0 1-3.500 3.500M12 14.500V18M8 20.500h8M9.500 18h5"/>',
  bracket: '<path d="M3.500 4.500H9v5H3.500M3.500 14.500H9v5H3.500M9 7h5v10H9M14 12h6.500"/>',
  league: '<path d="M3.500 20v-6.500H9V20M9 20V6h6v14M15 20v-9.500h5.500V20M2.500 20h19"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17c-5-5-5-12 0-17"/>',
  steps: '<path d="M3.500 5H8v5h5v5h5v4.500M14.500 16.500l3.500 3.500 3.500-3.500"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  lock: '<path d="M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  exit: '<path d="M14 4H6a1.500 1.500 0 0 0-1.500 1.500v13A1.500 1.500 0 0 0 6 20h8M10 12h10.500M16.500 8l4 4-4 4"/>',
  gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v2.600M12 18.400V21M3 12h2.600M18.400 12H21M5.600 5.600l1.900 1.900M16.500 16.500l1.900 1.900M18.400 5.600l-1.900 1.900M7.500 16.500l-1.900 1.900"/><circle cx="12" cy="12" r="6.600"/>',
  cloud: '<path d="M7 18.500h10a4 4 0 0 0 .600-7.950A5.800 5.800 0 0 0 6.400 9.900 4.350 4.350 0 0 0 7 18.500Z"/>',
  eye: '<path d="M2.500 12C4.800 7.800 8 5.700 12 5.700s7.200 2.100 9.500 6.300c-2.300 4.200-5.500 6.300-9.500 6.300S4.800 16.200 2.500 12Z"/><circle cx="12" cy="12" r="3"/>',
  person: '<circle cx="12" cy="8" r="3.800"/><path d="M4.800 20c0-4 2.900-6 7.200-6s7.200 2 7.200 6"/>',
  signal: '<path d="M3.500 9.500a12.500 12.500 0 0 1 17 0M6.800 13.200a7.700 7.700 0 0 1 10.400 0M10 16.700a3 3 0 0 1 4 0"/><path d="M12 19.500h.01"/>',
  people: '<path d="M8.500 11.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600ZM2.500 19.500c0-3.600 2.500-5.500 6-5.500s6 1.900 6 5.500M16 5.200a3.200 3.200 0 0 1 0 6.100M17.500 14.300c2.500.600 4 2.300 4 5.200"/>',
  erase: '<path d="M9 6H20v12H9L3.500 12ZM12 9.500l5 5M17 9.500l-5 5"/>',
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',
};
export function icon(name) {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`;
  return t.content.firstChild;
}
