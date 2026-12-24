// Diez temas originales y tranquilos, escritos como datos. Cada compás es "nota:tiempos ...";
// '-' es silencio. Forma: A A B A. El acompañamiento sale de los acordes y del estilo.
// lead lleva la melodía; reply la toma en la segunda vuelta, para que no canse.
export const THEMES = [
  {
    id: 'bossa', name: 'Bossa de la tarde', kind: 'Bossa nova', bpm: 116, beats: 4, style: 'bossa', lead: 'flute', reply: 'vibes', comp: 'guitar',
    A: {
      chords: 'Fmaj9 Fmaj9 Gm9 C13 Am9 D7b9 Gm9 C13',
      melody: ['A4:1.5 C5:.5 E5:2', '-:.5 D5:.5 C5:1 A4:2', 'Bb4:1.5 D5:.5 F5:2', '-:.5 E5:.5 D5:1 A4:2', 'G5:1.5 E5:.5 C5:2', 'F#5:1.5 Eb5:.5 C5:2', 'Bb4:1 D5:1 F5:1.5 D5:.5', 'E5:1.5 D5:.5 A4:2'],
    },
    B: {
      chords: 'Bbmaj9 Bbm6 Am9 D7b9 Gm9 C13 Fmaj9 C13',
      melody: ['D5:1 F5:1 A5:2', 'G5:1.5 F5:.5 Db5:2', 'C5:1 E5:1 G5:2', 'F#5:1.5 Eb5:.5 C5:2', 'Bb4:1 D5:1 F5:1.5 D5:.5', 'E5:1 D5:1 Bb4:2', 'A4:3 C5:1', '-:2 G4:1 Bb4:1'],
    },
  },
  {
    id: 'orilla', name: 'Orilla del mar', kind: 'Bossa nova', bpm: 108, beats: 4, style: 'bossa', lead: 'vibes', reply: 'flute', comp: 'guitar',
    A: {
      chords: 'Dmaj9 B7b9 Em9 A13 F#m7 B7b9 Em9 A13',
      melody: ['-:1 F#5:1 E5:1 C#5:1', 'D#5:1.5 C5:.5 A4:2', '-:1 G5:1 F#5:1 D5:1', 'C#5:1.5 B4:.5 F#5:2', '-:1 A5:1 E5:1 C#5:1', 'D#5:1.5 F#5:.5 A5:2', 'G5:1 F#5:1 D5:1 B4:1', 'C#5:3 -:1'],
    },
    B: {
      chords: 'Gmaj9 Gm6 F#m7 B7b9 Em9 A13 Dmaj9 A13',
      melody: ['B4:1 D5:1 F#5:2', 'E5:1.5 D5:.5 Bb4:2', 'A4:1 C#5:1 E5:2', 'D#5:1.5 C5:.5 A4:2', 'G4:1 B4:1 D5:1 F#5:1', 'E5:1 C#5:1 B4:2', 'A4:1 F#5:3', '-:3 E5:1'],
    },
  },
  {
    id: 'llovizna', name: 'Llovizna', kind: 'Bossa lenta', bpm: 98, beats: 4, style: 'bossa', lead: 'rhodes', reply: 'flute', comp: 'guitar',
    A: {
      chords: 'Cm9 Cm9 Fm9 Bb13 Ebmaj9 Abmaj9 Dm7b5 G7b9',
      melody: ['Eb5:1.5 D5:.5 G4:2', '-:1 G4:1 Bb4:1 D5:1', 'C5:1.5 Eb5:.5 G5:2', 'D5:1.5 C5:.5 G4:2', 'Bb4:1 D5:1 F5:2', 'Eb5:1.5 C5:.5 G4:2', 'Ab4:1 C5:1 F5:2', 'F5:1 D5:1 B4:2'],
    },
    B: {
      chords: 'Fm9 Bb13 Ebmaj9 C7b9 Fm9 G7b9 Cm9 G7b9',
      melody: ['Ab5:1.5 G5:.5 Eb5:2', 'D5:1.5 F5:.5 G5:2', 'Bb5:1.5 G5:.5 D5:2', 'E5:1 G5:1 Db5:2', 'C5:1 Eb5:1 Ab5:2', 'Ab5:1 F5:1 D5:1 B4:1', 'G4:1 C5:1 Eb5:2', 'D5:3 -:1'],
    },
  },
  {
    id: 'cafe', name: 'Café de la esquina', kind: 'Bossa jazz', bpm: 120, beats: 4, style: 'bossa', lead: 'guitar', reply: 'piano', comp: 'rhodes',
    A: {
      chords: 'Gmaj9 Em9 Am9 D13 Bm7 E7b9 Am9 D13',
      melody: ['D5:.5 B4:.5 F#5:1.5 E5:.5 D5:1', 'B4:1 G4:1 D5:2', 'C5:.5 E5:.5 G5:1.5 E5:.5 C5:1', 'B4:3 -:1', 'D5:.5 F#5:.5 A5:1.5 F#5:.5 D5:1', 'G#5:1 F5:1 D5:2', 'C5:1 E5:1 B4:2', 'F#5:1.5 E5:.5 C5:2'],
    },
    B: {
      chords: 'Cmaj9 Cm6 Bm7 E7b9 Am9 D13 Gmaj9 D13',
      melody: ['E5:1 G5:1 B5:2', 'A5:1.5 G5:.5 Eb5:2', 'F#5:1 D5:1 A5:2', 'G#5:1.5 F5:.5 D5:2', 'E5:1 C5:1 G5:2', 'F#5:1 E5:1 B4:2', 'D5:3 B4:1', '-:2 A4:1 C5:1'],
    },
  },
  {
    id: 'siesta', name: 'Siesta', kind: 'Balada', bpm: 70, beats: 4, style: 'ballad', lead: 'flute', reply: 'guitar', comp: 'rhodes',
    A: {
      chords: 'Ebmaj9 Cm9 Fm9 Bb13 Gm7 Cm9 Fm9 Bb13',
      melody: ['G4:1 Bb4:1 D5:2', 'Eb5:1.5 D5:.5 Bb4:2', 'Ab4:1 C5:1 G5:2', 'F5:1 D5:1 G4:2', 'Bb4:1 D5:1 F5:2', 'G5:1.5 Eb5:.5 D5:2', 'C5:1 Eb5:1 Ab4:2', 'G4:3 -:1'],
    },
    B: {
      chords: 'Abmaj9 Abm6 Gm7 C7b9 Fm9 Bb13 Ebmaj9 Bb13',
      melody: ['C5:1 Eb5:1 G5:2', 'F5:1.5 Eb5:.5 B4:2', 'D5:1 F5:1 Bb5:2', 'G5:1 E5:1 Db5:2', 'C5:1 Eb5:1 G5:2', 'F5:1.5 D5:.5 C5:2', 'Bb4:3 G4:1', '-:4'],
    },
  },
  {
    id: 'bolero', name: 'Bolero azul', kind: 'Bolero', bpm: 84, beats: 4, style: 'bolero', lead: 'guitar', reply: 'accordion', comp: 'rhodes',
    A: {
      chords: 'Em9 Am9 D13 Gmaj9 Cmaj9 F#m7b5 B7b9 Em9',
      melody: ['B4:1 E5:1 G5:2', 'E5:1.5 G5:.5 C5:2', 'F#5:1 E5:1 C5:2', 'B4:3 D5:1', 'E5:1 G5:1 B5:2', 'A5:1.5 E5:.5 C5:2', 'D#5:1 F#5:1 A5:2', 'G5:3 -:1'],
    },
    B: {
      chords: 'Am9 D13 Gmaj9 Cmaj9 F#m7b5 B7b9 Em9 B7b9',
      melody: ['C5:1 E5:1 G5:2', 'F#5:1.5 E5:.5 B4:2', 'D5:1 F#5:1 A5:2', 'G5:1.5 E5:.5 B4:2', 'C5:1 E5:1 A5:2', 'A5:1 F#5:1 D#5:2', 'E5:1 F#5:1 G5:2', 'F#5:2 D#5:2'],
    },
  },
  {
    id: 'noche', name: 'Medianoche', kind: 'Jazz suave', bpm: 76, beats: 4, style: 'swing', lead: 'vibes', reply: 'piano', comp: 'rhodes', swing: true,
    A: {
      chords: 'Am9 Fmaj9 Bm7b5 E7b9 Cmaj9 Fmaj9 Bm7b5 E7b9',
      melody: ['-:1 C5:1 E5:1.5 B4:.5', 'A4:2 C5:1 E5:1', 'D5:1.5 F5:.5 A5:2', 'G#5:1 F5:1 E5:2', '-:1 E5:1 G5:1.5 D5:.5', 'C5:2 A4:1 G4:1', 'A4:1 D5:1 F5:2', 'E5:1 D5:1 B4:2'],
    },
    B: {
      chords: 'Dm9 G13 Cmaj9 Fmaj9 Bm7b5 E7b9 Am9 E7b9',
      melody: ['F5:1.5 E5:.5 C5:2', 'B4:1 D5:1 E5:2', 'G5:1.5 E5:.5 D5:2', 'C5:1 E5:1 A4:2', 'D5:1 F5:1 A5:2', 'G#5:1.5 F5:.5 D5:2', 'C5:1 B4:1 E5:2', '-:2 D5:1 B4:1'],
    },
  },
  {
    id: 'salon', name: 'Piano de salón', kind: 'Jazz suave', bpm: 84, beats: 4, style: 'swing', lead: 'piano', reply: 'vibes', comp: 'guitar', swing: true,
    A: {
      chords: 'Cmaj9 A7b9 Dm9 G13 Em7 A7b9 Dm9 G13',
      melody: ['E5:1 G5:.5 E5:.5 D5:1 B4:1', 'C#5:1.5 E5:.5 G5:2', 'F5:1 A5:.5 F5:.5 E5:1 C5:1', 'B4:1.5 D5:.5 E5:2', 'G5:1 B5:.5 G5:.5 D5:2', 'C#5:1 E5:1 Bb4:2', 'A4:1 D5:1 F5:1 E5:1', 'D5:1 B4:1 A4:2'],
    },
    B: {
      chords: 'Fmaj9 Fm6 Em7 A7b9 Dm9 G13 Cmaj9 G13',
      melody: ['A5:1.5 G5:.5 E5:2', 'Ab5:1.5 G5:.5 D5:2', 'G5:1 E5:1 B4:2', 'C#5:1 E5:1 G5:2', 'F5:1 E5:1 A4:2', 'B4:1 D5:1 F5:1 E5:1', 'E5:1 D5:1 G4:2', '-:2 A4:1 B4:1'],
    },
  },
  {
    id: 'vals', name: 'Vals del espejo', kind: 'Vals', bpm: 100, beats: 3, style: 'waltz', lead: 'rhodes', reply: 'flute', comp: 'guitar',
    A: {
      chords: 'Gmaj9 Em9 Am9 D13 Bm7 Em9 Am9 D13',
      melody: ['B4:1 D5:1 F#5:1', 'G5:2 F#5:1', 'E5:1 C5:1 G5:1', 'F#5:3', 'A5:1 F#5:1 D5:1', 'B4:2 G4:1', 'C5:1 E5:1 B4:1', 'A4:3'],
    },
    B: {
      chords: 'Cmaj9 D13 Bm7 E7b9 Am9 D13 Gmaj9 D13',
      melody: ['G5:2 E5:1', 'F#5:1 E5:1 C5:1', 'D5:2 F#5:1', 'G#5:1 F5:1 D5:1', 'C5:1 E5:1 G5:1', 'B5:2 A5:1', 'D5:3', '-:1 C5:1 A4:1'],
    },
  },
  {
    id: 'tango', name: 'Tango del As', kind: 'Tango lento', bpm: 88, beats: 4, style: 'tango', lead: 'accordion', reply: 'piano', comp: 'guitar',
    A: {
      chords: 'Dm9 Gm9 A7b9 Dm9 Bbmaj9 Em7b5 A7b9 Dm9',
      melody: ['A4:1 D5:.5 F5:.5 E5:2', 'D5:1.5 F5:.5 Bb4:2', 'C#5:1 E5:.5 G5:.5 Bb5:2', 'A5:1.5 F5:.5 D5:2', 'D5:1 F5:1 A5:2', 'G5:1.5 E5:.5 Bb4:2', 'C#5:1 Bb4:1 G4:2', 'A4:3 -:1'],
    },
    B: {
      chords: 'Gm9 C13 Fmaj9 Bbmaj9 Em7b5 A7b9 Dm9 A7b9',
      melody: ['Bb4:1 D5:1 F5:2', 'E5:1.5 D5:.5 A4:2', 'A5:1.5 G5:.5 E5:2', 'F5:1 D5:1 A4:2', 'G5:1 Bb5:1 E5:2', 'C#5:1 E5:1 G5:2', 'F5:1.5 E5:.5 D5:2', '-:2 E5:1 C#5:1'],
    },
  },
];

const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitchOf = (letter, mark) => (PITCH[letter] + (mark === '#') - (mark === 'b') + 12) % 12;

// Cada acorde: `tones` son las cuatro notas del acompañamiento (sin la fundamental, que va en el bajo),
// `fifth` la segunda nota del bajo y `scale` las notas largas que le quedan bien a la melodía.
const QUALITY = {
  maj9: { tones: [4, 7, 11, 2], fifth: 7, scale: [0, 2, 4, 6, 7, 9, 11] },
  m9: { tones: [3, 7, 10, 2], fifth: 7, scale: [0, 2, 3, 5, 7, 9, 10] },
  m7: { tones: [3, 7, 10, 0], fifth: 7, scale: [0, 2, 3, 5, 7, 10] },
  m6: { tones: [3, 7, 9, 2], fifth: 7, scale: [0, 2, 3, 5, 7, 9, 11] },
  13: { tones: [4, 9, 10, 2], fifth: 7, scale: [0, 2, 4, 6, 7, 9, 10] },
  '7b9': { tones: [4, 7, 10, 1], fifth: 7, scale: [0, 1, 4, 7, 10] },
  m7b5: { tones: [3, 6, 10, 0], fifth: 6, scale: [0, 3, 5, 6, 10] },
};

export function parseNote(text) {
  const [, letter, mark, octave] = /^([A-G])([#b]?)(\d)$/.exec(text);
  return PITCH[letter] + (mark === '#') - (mark === 'b') + 12 * (Number(octave) + 1);
}
export function parseBar(text) {
  let at = 0;
  const notes = [];
  for (const token of text.split(' ')) {
    const [name, beats] = token.split(':');
    if (name !== '-') notes.push({ at, midi: parseNote(name), beats: Number(beats) });
    at += Number(beats);
  }
  return { notes, beats: at };
}
export function parseChord(text) {
  const [, letter, mark, quality] = /^([A-G])([#b]?)(.*)$/.exec(text);
  return { root: pitchOf(letter, mark), ...QUALITY[quality] };
}

/** Notas del acompañamiento, de grave a aguda. En guitarra una voz baja una octava: suena abierto. */
function voicing(chord, instrument) {
  const low = instrument === 'guitar' ? 57 : 54;
  const notes = chord.tones.map((t) => low + (((chord.root + t - low) % 12) + 12) % 12).sort((a, b) => a - b);
  if (instrument === 'guitar') notes[2] -= 12;
  return notes.sort((a, b) => a - b);
}

/** Bossa: la nota larga del tercer tiempo se adelanta medio tiempo, con el balanceo de siempre. */
function sway(notes) {
  return notes.map((n, i) => {
    const next = notes[i + 1];
    if (next?.at === 2 && next.beats >= 2 && n.at === 1) return { ...n, beats: .5 };
    if (n.at === 2 && n.beats >= 2 && notes[i - 1]?.at === 1) return { ...n, at: 1.5, beats: n.beats + .5 };
    return n;
  });
}

/** Eventos de un compás: [{ at, beats, midi, voice, gain }] en tiempos (pulsos). */
export function barEvents(theme, index) {
  const form = ['A', 'A', 'B', 'A'], total = form.length * 8;
  const turn = Math.floor(index / total) % 3, i = index % total;
  const section = form[Math.floor(i / 8)], part = theme[section], b = i % 8;
  const chords = part.chords.split(' ').map(parseChord);
  const chord = chords[b], next = chords[(b + 1) % 8];
  const events = [];
  const add = (at, beats, midi, voice, gain) => events.push({ at, beats, midi, voice, gain });
  const root = 28 + (chord.root + 8) % 12; // contrabajo entre Mi1 y Re#2
  const bass = (at, beats, step = 0, gain = .5) => add(at, beats, root + step, 'bass', gain);
  const five = root + chord.fifth > 43 ? chord.fifth - 12 : chord.fifth, fifth = root + five < 28 ? five + 12 : five;
  const notes = voicing(chord, theme.comp);
  // Los dedos no caen justo juntos: la cuerda más aguda llega un poquito después.
  const comp = (at, beats, gain = .13) => notes.forEach((m, k) => add(at + k * .012, beats, m, theme.comp, gain * (k ? 1 : .85)));
  const arpeggio = (times, beats, gain) => times.forEach((at, k) => add(at, beats, notes[[0, 2, 1, 3, 2, 1, 3, 2][k]], theme.comp, gain));
  const drum = (name, at, gain) => add(at, .2, 0, name, gain);

  if (theme.style === 'bossa') {
    bass(0, 1.4); bass(1.5, .5, 0, .3); bass(2, 1.4, fifth, .46); bass(3.5, .5, fifth, .28);
    (b % 2 ? [.5, 2, 3] : [0, 1, 2.5]).forEach((at, k) => comp(at, k === 2 ? 1.1 : .8, k ? .12 : .14));
    for (let k = 0; k < 8; k++) drum('shaker', k / 2, k % 2 ? .03 : .018);
    (b % 2 ? [1, 2.5] : [0, 1.5, 3]).forEach((at) => drum('rim', at, .05));
  }
  if (theme.style === 'ballad') {
    bass(0, 2.6); bass(3, 1, fifth, .34);
    arpeggio([0, .5, 1, 1.5, 2, 2.5, 3, 3.5], 1.8, .12);
    drum('brush', 1, .03); drum('brush', 3, .03);
  }
  if (theme.style === 'bolero') {
    bass(0, 1.8); bass(2, .9, fifth, .42); bass(3, .9, 0, .4);
    arpeggio([.5, 1, 1.5, 2, 2.5, 3, 3.5], 1.2, .12);
    for (let k = 0; k < 8; k++) if (k !== 1) drum('shaker', k / 2, k % 2 ? .018 : .03);
  }
  if (theme.style === 'swing') {
    // Bajo en blancas, y un cromatismo que empuja hacia el acorde que viene.
    const target = 28 + (next.root + 8) % 12, lead = target > root ? target - 1 : target + 1;
    bass(0, 1.9); bass(2, b % 2 ? .95 : 1.9, fifth, .42); if (b % 2) bass(3, .9, lead - root, .36);
    comp(b % 2 ? 0 : 1.5, 1.6, .12); if (b % 2) comp(2.5, 1.2, .1);
    [0, 1, 1.5, 2, 3, 3.5].forEach((at) => drum('brush', at, at % 2 === 1 ? .05 : .026));
  }
  if (theme.style === 'waltz') { bass(0, 2.6, b % 2 ? fifth : 0); comp(1, .9, .12); comp(2, .9, .095); drum('brush', 1, .026); drum('brush', 2, .026); }
  if (theme.style === 'tango') { bass(0, 1.3, 0, .5); bass(1.5, .5, 0, .34); bass(2, .9, fifth, .44); bass(3, .9, 0, .4); comp(0, .9, .12); comp(1.5, .45, .09); comp(2, .8, .11); comp(3, .8, .1); }

  // Tres vueltas distintas: canta el solista, responde el otro, y en la tercera las A son sólo acompañamiento.
  if (turn !== 2 || section === 'B') {
    const bar = parseBar(part.melody[b]).notes, voice = turn ? theme.reply : theme.lead;
    for (const n of theme.style === 'bossa' ? sway(bar) : bar) events.push({ ...n, voice, gain: .3 * (n.at === 0 || n.beats >= 2 ? 1 : .86), lead: true });
  }
  return theme.swing ? events.map((e) => ({ ...e, at: e.at % 1 === .5 ? e.at + .16 : e.at })) : events;
}
