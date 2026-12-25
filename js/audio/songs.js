// Los veinticinco temas: cinco estilos con cinco temas cada uno, todos tranquilos. Son grabaciones de
// music/<id>.m4a, instrumentales y hechas para el juego con ElevenLabs, con la misma sonoridad entre sí.
// `v` es la huella del archivo: la escribe `npm run sellar`.
export const STYLES = {
  bossa: { name: 'Bossa', color: '#41b3a4' },
  jazz: { name: 'Jazz', color: '#e8a63a' },
  blues: { name: 'Blues', color: '#6f9be0' },
  balada: { name: 'Balada', color: '#b877c9' },
  salsa: { name: 'Salsa', color: '#d9565c' },
};

export const THEMES = [
  { id: 'brisa', style: 'bossa', name: 'Brisa', kind: 'Flauta y guitarra', seconds: 99.5, v: 'a1b5b65936' },
  { id: 'luna', style: 'bossa', name: 'Luna clara', kind: 'Vibráfono y guitarra', seconds: 98.1, v: '5c8bb001fd' },
  { id: 'hamaca', style: 'bossa', name: 'Hamaca', kind: 'Guitarra sola', seconds: 96.6, v: '3cedb56744' },
  { id: 'costanera', style: 'bossa', name: 'Costanera', kind: 'Piano y guitarra', seconds: 99.8, v: '658f8fdf0d' },
  { id: 'atardecer', style: 'bossa', name: 'Atardecer', kind: 'Saxo y guitarra', seconds: 98.9, v: 'b6086dba41' },
  { id: 'medianoche', style: 'jazz', name: 'Medianoche', kind: 'Trío de piano', seconds: 98.4, v: 'c7d998ed82' },
  { id: 'vitral', style: 'jazz', name: 'Vitral', kind: 'Vibráfono y piano', seconds: 96.8, v: 'c36ca81dcd' },
  { id: 'penumbra', style: 'jazz', name: 'Penumbra', kind: 'Saxo y piano', seconds: 98.3, v: '94d0cf0f11' },
  { id: 'sobremesa', style: 'jazz', name: 'Sobremesa', kind: 'Trío de guitarra', seconds: 100.1, v: '80ef9bb8f3' },
  { id: 'neon', style: 'jazz', name: 'Neón', kind: 'Piano eléctrico y trompeta', seconds: 99.3, v: 'cea2ae408a' },
  { id: 'humo', style: 'blues', name: 'Humo azul', kind: 'Guitarra y órgano', seconds: 100, v: '7b26331b4e' },
  { id: 'corredor', style: 'blues', name: 'El corredor', kind: 'Guitarra sola', seconds: 99.1, v: 'fc8c870239' },
  { id: 'copa', style: 'blues', name: 'Última copa', kind: 'Piano y contrabajo', seconds: 96.5, v: 'cab3d0f796' },
  { id: 'camino', style: 'blues', name: 'Camino viejo', kind: 'Armónica y guitarra', seconds: 100.1, v: '29e8bcfec5' },
  { id: 'rio', style: 'blues', name: 'Río lento', kind: 'Piano eléctrico y guitarra', seconds: 99.3, v: '0ce01e88bd' },
  { id: 'carta', style: 'balada', name: 'La carta', kind: 'Piano, guitarra y chelo', seconds: 98.4, v: 'd4af820580' },
  { id: 'nieve', style: 'balada', name: 'Nieve', kind: 'Piano solo', seconds: 99.8, v: 'e178565ef2' },
  { id: 'abrazo', style: 'balada', name: 'El abrazo', kind: 'Dos guitarras', seconds: 98.7, v: 'f05face838' },
  { id: 'promesa', style: 'balada', name: 'Promesa', kind: 'Chelo y piano', seconds: 100.1, v: 'f9f54af5ec' },
  { id: 'vals', style: 'balada', name: 'Vals de abril', kind: 'Piano, guitarra y flauta', seconds: 99.3, v: '6777779d28' },
  { id: 'cafe', style: 'salsa', name: 'Café', kind: 'Trompeta y piano', seconds: 98.9, v: 'cad996e111' },
  { id: 'terraza', style: 'salsa', name: 'La terraza', kind: 'Tres cubano y guitarra', seconds: 98.1, v: 'f5fbdd6fd9' },
  { id: 'abanico', style: 'salsa', name: 'Abanico', kind: 'Flauta y piano', seconds: 99.1, v: '2534570e47' },
  { id: 'malecon', style: 'salsa', name: 'Malecón', kind: 'Vibráfono y piano', seconds: 98.1, v: 'cef37e5406' },
  { id: 'farol', style: 'salsa', name: 'Farol', kind: 'Piano y guitarra', seconds: 97.1, v: '4bd25041cd' },
];
export const getTheme = (id) => THEMES.find((t) => t.id === id);

/** El tema que sigue (step 1) o el anterior (-1). queue: 'todos' recorre los veinticinco; si no, da la vuelta dentro de su estilo. */
export function neighbour(id, queue, step) {
  const { style } = getTheme(id), list = queue === 'todos' ? THEMES : THEMES.filter((t) => t.style === style);
  return list[(list.findIndex((t) => t.id === id) + step + list.length) % list.length].id;
}
