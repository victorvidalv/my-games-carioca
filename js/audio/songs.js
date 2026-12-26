// Los treinta y cinco temas: cinco estilos con siete temas cada uno, todos tranquilos. Son grabaciones de
// music/<id>.m4a, instrumentales y hechas para el juego con ElevenLabs y Sound, con la misma sonoridad entre sí.
// `v` es la huella del archivo y `bytes` su peso: los escribe `npm run sellar`.
export const STYLES = {
  bossa: { name: 'Bossa', color: '#41b3a4' },
  jazz: { name: 'Jazz', color: '#e8a63a' },
  blues: { name: 'Blues', color: '#6f9be0' },
  balada: { name: 'Balada', color: '#b877c9' },
  salsa: { name: 'Salsa', color: '#d9565c' },
};

export const THEMES = [
  { id: 'brisa', style: 'bossa', name: 'Brisa', kind: 'Flauta y guitarra', seconds: 112, bytes: 1381603, v: 'ee42d6c617' },
  { id: 'luna', style: 'bossa', name: 'Luna clara', kind: 'Vibráfono y guitarra', seconds: 112, bytes: 1371161, v: '930c55012c' },
  { id: 'hamaca', style: 'bossa', name: 'Hamaca', kind: 'Guitarra sola', seconds: 96.6, bytes: 785303, v: '3cedb56744' },
  { id: 'costanera', style: 'bossa', name: 'Costanera', kind: 'Piano y guitarra', seconds: 99.8, bytes: 810195, v: '658f8fdf0d' },
  { id: 'atardecer', style: 'bossa', name: 'Atardecer', kind: 'Saxo y guitarra', seconds: 98.9, bytes: 803136, v: 'b6086dba41' },
  { id: 'patio', style: 'bossa', name: 'Patio de lluvia', kind: 'Clarinete y guitarra', seconds: 106, bytes: 1297365, v: '402180c590' },
  { id: 'velero', style: 'bossa', name: 'Velero', kind: 'Acordeón y piano', seconds: 106, bytes: 1299634, v: 'f4aeb600c5' },
  { id: 'medianoche', style: 'jazz', name: 'Medianoche', kind: 'Trío de piano', seconds: 98.4, bytes: 799049, v: 'c7d998ed82' },
  { id: 'vitral', style: 'jazz', name: 'Vitral', kind: 'Vibráfono y piano', seconds: 96.8, bytes: 786789, v: 'c36ca81dcd' },
  { id: 'penumbra', style: 'jazz', name: 'Penumbra', kind: 'Saxo y piano', seconds: 98.3, bytes: 798306, v: '94d0cf0f11' },
  { id: 'sobremesa', style: 'jazz', name: 'Sobremesa', kind: 'Trío de guitarra', seconds: 100.1, bytes: 813167, v: '80ef9bb8f3' },
  { id: 'neon', style: 'jazz', name: 'Neón', kind: 'Piano eléctrico y trompeta', seconds: 112, bytes: 1369508, v: '34174dfe34' },
  { id: 'seda', style: 'jazz', name: 'Seda', kind: 'Fliscorno y piano', seconds: 106, bytes: 1299757, v: '347159a747' },
  { id: 'tinta', style: 'jazz', name: 'Tinta azul', kind: 'Contrabajo y guitarra', seconds: 106, bytes: 1300891, v: 'ad69020ae0' },
  { id: 'humo', style: 'blues', name: 'Humo azul', kind: 'Guitarra y órgano', seconds: 100, bytes: 812052, v: '7b26331b4e' },
  { id: 'corredor', style: 'blues', name: 'El corredor', kind: 'Guitarra sola', seconds: 99.1, bytes: 804994, v: 'fc8c870239' },
  { id: 'copa', style: 'blues', name: 'Última copa', kind: 'Piano y contrabajo', seconds: 96.5, bytes: 784560, v: 'cab3d0f796' },
  { id: 'camino', style: 'blues', name: 'Camino viejo', kind: 'Armónica y guitarra', seconds: 100.1, bytes: 813167, v: '29e8bcfec5' },
  { id: 'rio', style: 'blues', name: 'Río lento', kind: 'Piano eléctrico y guitarra', seconds: 112, bytes: 1380706, v: '6e6eeaf209' },
  { id: 'ambar', style: 'blues', name: 'Ámbar', kind: 'Saxo y piano eléctrico', seconds: 102.5, bytes: 1255810, v: 'f9d63b82dd' },
  { id: 'puente', style: 'blues', name: 'El puente', kind: 'Guitarra slide y acústica', seconds: 104.3, bytes: 1281680, v: '7b47d2b3be' },
  { id: 'carta', style: 'balada', name: 'La carta', kind: 'Piano, guitarra y chelo', seconds: 112, bytes: 1369458, v: '69803f7cb1' },
  { id: 'nieve', style: 'balada', name: 'Nieve', kind: 'Piano solo', seconds: 112, bytes: 1369261, v: 'c7752789f9' },
  { id: 'abrazo', style: 'balada', name: 'El abrazo', kind: 'Dos guitarras', seconds: 98.7, bytes: 801650, v: 'f05face838' },
  { id: 'promesa', style: 'balada', name: 'Promesa', kind: 'Chelo y piano', seconds: 100.1, bytes: 812796, v: 'f9f54af5ec' },
  { id: 'vals', style: 'balada', name: 'Vals de abril', kind: 'Piano, guitarra y flauta', seconds: 99.3, bytes: 806851, v: '6777779d28' },
  { id: 'orilla', style: 'balada', name: 'La orilla', kind: 'Viola y arpa', seconds: 106, bytes: 1296337, v: '5b856a66cb' },
  { id: 'lucero', style: 'balada', name: 'Lucero', kind: 'Piano y clarinete', seconds: 104, bytes: 1272006, v: '27c1722ea9' },
  { id: 'cafe', style: 'salsa', name: 'Café', kind: 'Trompeta y piano', seconds: 112, bytes: 1375605, v: '4fdfef211d' },
  { id: 'terraza', style: 'salsa', name: 'La terraza', kind: 'Tres cubano y guitarra', seconds: 112, bytes: 1386684, v: 'c8356d16fb' },
  { id: 'abanico', style: 'salsa', name: 'Abanico', kind: 'Flauta y piano', seconds: 99.1, bytes: 804622, v: '2534570e47' },
  { id: 'malecon', style: 'salsa', name: 'Malecón', kind: 'Vibráfono y piano', seconds: 98.1, bytes: 797192, v: 'cef37e5406' },
  { id: 'farol', style: 'salsa', name: 'Farol', kind: 'Piano y guitarra', seconds: 97.1, bytes: 788647, v: '4bd25041cd' },
  { id: 'guayaba', style: 'salsa', name: 'Guayaba', kind: 'Marimba y piano', seconds: 106, bytes: 1312692, v: '25102f2995' },
  { id: 'balcon', style: 'salsa', name: 'El balcón', kind: 'Trombón y guitarra', seconds: 106, bytes: 1309475, v: '801a188ee5' },
];
export const getTheme = (id) => THEMES.find((t) => t.id === id);
