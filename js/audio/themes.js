// Cinco temas originales de salón, escritos como datos. Cada compás es "nota:tiempos ...";
// '-' es silencio. Forma: A A B A. El acompañamiento sale de los acordes y del estilo.
export const THEMES = [
  {
    id: 'salon', name: 'Piano de salón', bpm: 100, beats: 4, style: 'stride', lead: 'piano',
    A: {
      chords: 'C C F C D7 G7 C G7',
      melody: ['E5:.5 C5:.5 E5:1 G5:.5 E5:.5 C5:1', 'E5:.5 G5:1 A5:.5 G5:1 E5:1', 'F5:.5 A5:.5 C6:1 A5:.5 F5:.5 D5:1', 'E5:.5 G5:1 E5:.5 C5:2',
        'D5:.5 F#5:.5 A5:1 F#5:.5 A5:.5 D5:1', 'B4:.5 D5:.5 G5:1 F5:.5 D5:.5 B4:1', 'C5:.5 E5:.5 G5:.5 E5:.5 C5:1 E5:1', 'D5:1 B4:.5 G4:.5 A4:.5 B4:.5 -:1'],
    },
    B: {
      chords: 'F Fm C A7 D7 G7 C G7',
      melody: ['A5:1.5 F5:.5 C5:1 F5:1', 'G#5:1.5 F5:.5 C5:1 F5:1', 'G5:1 E5:.5 G5:.5 C6:1 G5:1', 'A5:.5 G5:.5 E5:1 C#5:2',
        'D5:.5 E5:.5 F#5:1 A5:1 F#5:1', 'G5:.5 F5:.5 D5:1 B4:1 D5:1', 'C5:1 E5:.5 G5:.5 C6:2', '-:1 G4:.5 A4:.5 B4:1 D5:1'],
    },
  },
  {
    id: 'bossa', name: 'Bossa de la tarde', bpm: 124, beats: 4, style: 'bossa', lead: 'flute',
    A: {
      chords: 'Fmaj7 Fmaj7 Gm7 C7 Am7 D7 Gm7 C7',
      melody: ['A4:1.5 C5:.5 E5:2', '-:.5 D5:.5 C5:1 A4:2', 'A#4:1.5 D5:.5 F5:2', '-:.5 E5:.5 D5:1 C5:2', 'E5:1.5 C5:.5 G5:2', '-:.5 F#5:.5 E5:1 D5:2', 'F5:1.5 D5:.5 A#4:1 A4:1', 'G4:1 A#4:1 C5:2'],
    },
    B: {
      chords: 'A#maj7 C7 Am7 Dm7 Gm7 C7 Fmaj7 C7',
      melody: ['D5:1 F5:1 A5:2', 'G5:1.5 E5:.5 C5:2', 'C5:1 E5:1 G5:2', 'F5:1.5 D5:.5 A4:2', 'A#4:1 D5:1 F5:1.5 E5:.5', 'D5:1 C5:1 A#4:2', 'A4:3 C5:1', '-:2 G4:1 A#4:1'],
    },
  },
  {
    id: 'noche', name: 'Medianoche', bpm: 90, beats: 4, style: 'swing', lead: 'vibes', swing: true,
    A: {
      chords: 'Am7 Dm7 G7 Cmaj7 Fmaj7 Bm7b5 E7 Am7',
      melody: ['-:1 A4:.5 C5:.5 E5:1.5 D5:.5', 'C5:1 A4:1 D5:2', '-:1 B4:.5 D5:.5 F5:1.5 E5:.5', 'D5:1 B4:1 C5:2', '-:1 A4:.5 C5:.5 E5:1 C5:1', 'D5:1.5 F5:.5 A4:2', 'G#4:1 B4:1 E5:1 D5:1', 'C5:1 B4:.5 C5:.5 A4:2'],
    },
    B: {
      chords: 'Dm7 Dm7 Am7 Am7 Bm7b5 E7 Am7 E7',
      melody: ['F5:1.5 E5:.5 D5:2', '-:.5 A4:.5 D5:1 F5:2', 'E5:1.5 D5:.5 C5:2', '-:.5 G4:.5 C5:1 E5:2', 'D5:1 F5:1 A5:1.5 G5:.5', 'G#5:1 E5:1 D5:1 B4:1', 'C5:1 E5:1 A4:2', '-:2 B4:1 G#4:1'],
    },
  },
  {
    id: 'vals', name: 'Vals del espejo', bpm: 132, beats: 3, style: 'waltz', lead: 'musicbox',
    A: {
      chords: 'G G D7 D7 Am7 D7 G D7',
      melody: ['B4:1 D5:1 G5:1', 'F#5:2 E5:1', 'D5:1 F#5:1 A5:1', 'C5:3', 'E5:1 C5:1 A4:1', 'F#5:2 D5:1', 'B4:1 D5:1 B4:1', 'A4:3'],
    },
    B: {
      chords: 'Em Em Bm Bm C G A7 D7',
      melody: ['G5:2 F#5:1', 'E5:1 G5:1 B5:1', 'F#5:2 E5:1', 'D5:3', 'E5:1 G5:1 C6:1', 'B5:2 G5:1', 'C#5:1 E5:1 G5:1', 'F#5:1 E5:1 D5:1'],
    },
  },
  {
    id: 'tango', name: 'Tango del As', bpm: 112, beats: 4, style: 'tango', lead: 'accordion',
    A: {
      chords: 'Dm Dm A7 A7 A7 A7 Dm A7',
      melody: ['A4:.5 D5:.5 F5:1 E5:.5 D5:.5 F5:1', 'A5:1.5 G5:.5 F5:1 D5:1', 'E5:.5 G5:.5 A#5:1 A5:.5 G5:.5 E5:1', 'C#5:1.5 E5:.5 A4:2', 'G5:.5 F5:.5 E5:1 C#5:1 E5:1', 'G5:1.5 F5:.5 E5:1 C#5:1', 'D5:.5 F5:.5 A5:1 F5:1 D5:1', 'C#5:.5 D5:.5 E5:1 A4:2'],
    },
    B: {
      chords: 'Gm Dm A7 Dm Gm Dm E7 A7',
      melody: ['A#5:1.5 A5:.5 G5:2', 'A5:1.5 G5:.5 F5:2', 'G5:1 E5:.5 C#5:.5 E5:1 G5:1', 'F5:1.5 E5:.5 D5:2', 'D5:.5 G5:.5 A#5:1 A5:1 G5:1', 'F5:.5 A5:.5 D6:1 A5:2', 'G#5:1 E5:.5 G#5:.5 B5:2', 'A5:1 G5:1 E5:1 C#5:1'],
    },
  },
];

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m7b5: [0, 3, 6, 10] };

export function parseNote(text) {
  const [, name, octave] = /^([A-G]#?)(\d)$/.exec(text);
  return NOTES.indexOf(name) + 12 * (Number(octave) + 1);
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
  const [, root, quality] = /^([A-G]#?)(.*)$/.exec(text);
  return { root: NOTES.indexOf(root), tones: QUALITY[quality] };
}

/** Eventos de un compás: [{ at, beats, midi, voice, gain }] en tiempos (pulsos). */
export function barEvents(theme, index) {
  const form = ['A', 'A', 'B', 'A'], total = form.length * 8;
  const pass = Math.floor(index / total), i = index % total;
  const part = theme[form[Math.floor(i / 8)]], b = i % 8;
  const chords = part.chords.split(' ').map(parseChord);
  const chord = chords[b], next = chords[(b + 1) % 8];
  const events = [];
  const add = (at, beats, midi, voice, gain) => events.push({ at, beats, midi, voice, gain });
const low = 33 + (chord.root + 3) % 12; // fundamental entre La1 y Sol#2
  const bass = (at, beats, step = 0, gain = .5) => add(at, beats, low + step < 31 ? low + step + 12 : low + step, 'bass', gain);
  const comp = (at, beats, gain = .13) => chord.tones.forEach((t) => add(at, beats, 55 + ((chord.root + t - 55) % 12 + 12) % 12, 'comp', gain));
  const brush = (at, gain) => add(at, .2, 0, 'brush', gain);
  const fifth = chord.tones[2];

  if (theme.style === 'stride') { bass(0, .9); comp(1, .5); bass(2, .9, fifth - 12, .42); comp(3, .5); }
  if (theme.style === 'waltz') { bass(0, 1.6); comp(1, .6); comp(2, .6, .1); }
  if (theme.style === 'bossa') {
    bass(0, 1.4); bass(1.5, .5, 0, .34); bass(2, 1.4, fifth - 12); bass(3.5, .5, fifth - 12, .34);
    (b % 2 ? [.5, 2, 3] : [0, 1, 2.5]).forEach((at) => comp(at, .6));
    for (let k = 0; k < 8; k++) brush(k / 2, k % 4 === 2 ? .07 : .035);
  }
  if (theme.style === 'swing') {
    const step = (next.root - chord.root + 18) % 12 - 6;
    [0, chord.tones[1], fifth, step > 0 ? step - 1 : step + 1].forEach((s, k) => bass(k, .95, s, k ? .42 : .5));
    comp(1.5, .4); if (b % 2) comp(3, .8, .1);
    brush(0, .05); brush(1, .09); brush(1.5, .04); brush(2, .05); brush(3, .09); brush(3.5, .04);
  }
  if (theme.style === 'tango') { bass(0, 1.2, 0, .55); bass(1.5, .5, 0, .4); bass(2, .9, fifth - 12, .5); bass(3, .9, 0, .45); comp(0, .3, .15); comp(1.5, .25); comp(2, .3); comp(3, .3); }

  // Cada tercera vuelta la melodía descansa en las A: así no cansa jugando largo rato.
  if (!(pass % 3 === 2 && part === theme.A))
    for (const n of parseBar(part.melody[b]).notes) add(n.at, n.beats, n.midi, 'lead', .3);
  return theme.swing ? events.map((e) => ({ ...e, at: e.at % 1 === .5 ? e.at + .16 : e.at })) : events;
}
