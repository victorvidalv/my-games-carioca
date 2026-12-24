// Íconos de línea, 24×24, heredan el color del texto.
const PATHS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z"/>',
  swap: '<path d="M8 7L3 12l5 5M16 7l5 5-5 5M3 12h18"/>',
  table: '<path d="M6 7h12l3 5H3ZM4.500 12v7.500M19.500 12v7.500M8.500 12v4M15.500 12v4"/>',
  back: '<path d="M9 7l-5 5 5 5M4 12h10a6 6 0 0 1 6 6"/>',
  drop: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  scores: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.6M12 16.8v.1"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.500v-13L7.500 9.500ZM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  voice: '<path d="M12 3.500a2.800 2.800 0 0 1 2.800 2.800v5a2.800 2.800 0 0 1-5.600 0v-5A2.800 2.800 0 0 1 12 3.500ZM6 11.500a6 6 0 0 0 12 0M12 17.500V21M9 21h6"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
  fast: '<path d="M4 6l7 6-7 6ZM13 6l7 6-7 6Z"/>',
  talk: '<path d="M5 5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="M8 10.500h.1M12 10.500h.1M16 10.500h.1"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  star: '<path fill="currentColor" d="M12 3l2.700 5.700 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.800Z"/>',
  crown: '<path d="M4 18h16M4.500 15L3 7l5 3.500L12 4l4 6.500L21 7l-1.500 8Z"/>',
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',
};
export function icon(name) {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`;
  return t.content.firstChild;
}
