// Desde el segundo tour: que la ruta tenga sentido, que Tessa sólo recuerde lo que pasó, y que cada historia se cuente entera, una vez y en orden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DATES, ME, dateOf, idOf, isOver, placeOf, settle, tablesOf } from '../js/engine/league.js';
import { createRng } from '../js/engine/rng.js';
import { MODE, describe, known, newLeague, readSaved, tripOf } from '../js/modes/tour/save.js';
import { atlasOf } from '../js/modes/tour/ui/atlas.js';
import { AGAIN, ANYWHERE, LAST_TOUR } from '../js/tessa/again-lines.js';
import { cleanAlbum, joinAlbums, recall } from '../js/tessa/album.js';
import { cityName } from '../js/tessa/cities.js';
import { brief, goodbye, opening } from '../js/tessa/coach.js';
import { dearOf, ordinal, pastOf, recollect, turn } from '../js/tessa/memories.js';
import { MOODS } from '../js/tessa/poses.js';
import { FIRST_ROUTE, LISTED, distance, isRoute, newRoute, stopsOf } from '../js/tessa/routes.js';
import { OLD, PLAIN, STORIES, storyOf } from '../js/tessa/stories/index.js';

const who = known('Ana'), copy = (x) => JSON.parse(JSON.stringify(x));
/** Alguien que juega un tour detrás de otro. */
class Traveller {
  constructor(seed, name = 'Ana') { Object.assign(this, { l: null, album: [], at: 1e9, seed, name, rng: createRng(seed) }); }
  begin() { this.l = newLeague({ level: 'normal' }, this.l, this.seed++, this.name, undefined, this.album); return this; }
  play(dates = DATES) {
    for (let i = 0; i < dates && !isOver(this.l); i++) {
      const place = 1 + Math.floor(this.rng() * 3), rest = [1, 2, 3].filter((x) => x !== place), marks = [1, 0, -1], rounds = Array.from({ length: 8 }, () => [0, 5, 9]);
      this.l = settle(this.l, { places: [place, ...rest], marks: [place, ...rest].map((p) => marks[p - 1]) });
      this.album = recall(this.album, this.l, [{ at: this.at += 1000, points: 80, closed: 1 + Math.floor(this.rng() * 4), down: 7, place, cup: marks[place - 1], level: 'normal', tally: 'copa' }], rounds);
    }
    return this;
  }
}

test('el primer tour va por la ruta de siempre, y el segundo ya trae la suya', () => {
  const p = new Traveller(3).begin();
  assert.deepEqual([p.l.route, p.l.story, p.l.past], [undefined, undefined, undefined]);
  assert.deepEqual(stopsOf(p.l).map((c) => c.id), FIRST_ROUTE);
  assert.deepEqual(stopsOf(p.l).filter((c) => c.wear === 'gala').map((c) => c.id), ['rio-de-janeiro']);
  p.play(6).begin(); // lo dejó a medias: sigue siendo el primero
  assert.deepEqual([p.l.tours, p.l.route], [0, undefined]);
  p.play().begin();
  assert.ok(isRoute(p.l.route));
  assert.deepEqual([p.l.tours, p.l.story, Object.values(p.l.past.cities).every((c) => c.ago === 1)], [1, 'lista', true]);
});

test('diez tours seguidos: ciudades nuevas primero, siempre hacia el este y sin partir ni terminar donde otro', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const past = [FIRST_ROUTE], seen = new Set(FIRST_ROUTE);
    for (let n = 2; n <= 10; n++) {
      const route = newRoute(past, seed * 100 + n), fresh = route.filter((id) => !seen.has(id)).length, stops = stopsOf({ route }), { spots } = atlasOf(stops, 2);
      assert.ok(isRoute(route));
      if (n <= 3) assert.equal(fresh, 10, `tour ${n}`);
      assert.ok(spots.at(-1)[0] - spots[0][0] < 1910, 'una vuelta completa y, a lo más, un poquito');
      assert.ok(!past.some((r) => r[0] === route[0] || r.at(-1) === route.at(-1)), `tour ${n} parte o termina como otro`);
      for (const [i, c] of stops.entries()) { assert.ok(existsSync(`img/tour/${c.id}.webp`)); if (i < DATES - 1) { assert.ok(['tren', 'barco', 'avión'].includes(c.by)); if (c.by === 'tren') assert.ok(distance(c.at, stops[i + 1].at) < 2000, `${c.name} a ${stops[i + 1].name} en tren`); } }
      assert.deepEqual(newRoute(past, seed * 100 + n), route, 'con lo mismo sale lo mismo');
      past.push(route); route.forEach((id) => seen.add(id));
    }
    assert.equal(seen.size, 35, 'en diez tours se conocen todas');
  }
});

test('lo que recuerda de cada ciudad es lo que pasó ahí la última vez, y si algo no se sabe, no lo dice', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const p = new Traveller(seed).begin(), done = [];
    for (let n = 1; n <= 5; n++) {
      p.play(); done.push(p.l); p.begin();
      const { past, route } = p.l;
      assert.deepEqual([past.place, past.over, past.route], [placeOf(done.at(-1)), true, stopsOf(done.at(-1)).map((c) => c.id)]);
      for (const id of route) {
        const at = done.findLastIndex((l) => stopsOf(l).some((c) => c.id === id)), was = past.cities[id];
        if (at < 0) { assert.equal(was, undefined); continue; }
        const d = stopsOf(done[at]).findIndex((c) => c.id === id), mine = tablesOf(done[at], d)[0], place = mine.find((x) => x.id === ME).place;
        assert.deepEqual([was.ago, was.place, was.final], [done.length - at, place, d === DATES - 1]);
        assert.equal(mine.find((x) => x.id === was.rival).place, place === 1 ? 2 : 1);
      }
      assert.equal(past.left, LISTED.filter((id) => !route.includes(id) && !done.some((l) => stopsOf(l).some((c) => c.id === id))).length);
    }
  }
  // Un tour que se rearmó, o que nadie anotó: se sabe por dónde fueron y nada más.
  const route = newRoute([FIRST_ROUTE], 4), bare = { route, past: pastOf([], route) }, id = route.find((x) => FIRST_ROUTE.includes(x));
  assert.deepEqual(bare.past.cities[id], { ago: 1, place: null, rival: null, closed: null, final: id === 'rio-de-janeiro' });
  assert.deepEqual(recollect(bare, id, who.nameOf), { own: [], more: ANYWHERE[0], names: { vez: 'la vuelta pasada', rival: null, cerradas: null } });
  assert.equal(recollect(bare, route.find((x) => LISTED.includes(x)), who.nameOf), null);
});

test('las frases de los recuerdos dicen el lugar que corresponde y no suponen nada más', () => {
  const RIGHT = { 1: /ganaste|gan[oóa]|¿sabes quién/i, 2: /segundo lugar|un punto|solo te ganó/i, 3: /sin puntos|nos (ganó|pasó|mandó|fue mal|tocó perder|dieron)|perdimos|tercer lugar|manos vacías|lágrima|no (fue amable|quiso ayudar|salió nada)|ganó \{rival\}|quedamos como/i };
  for (const [id, by] of [...Object.entries(AGAIN), ['cualquiera', ANYWHERE]]) for (const place of [1, 2, 3]) {
    assert.ok(by[place].length, `${id} ${place}`);
    for (const [mood, text] of by[place]) { assert.match(text, RIGHT[place], text); assert.ok(MOODS.includes(mood), mood); assert.ok(text.length <= 150, text); }
  }
  assert.deepEqual(Object.keys(AGAIN).sort(), [...FIRST_ROUTE].sort());
  for (const [, text] of ANYWHERE[0]) assert.doesNotMatch(text, /ganaste|segundo|tercer|perd(iste|imos)/i);
  const all = [...Object.values(AGAIN).flatMap((x) => Object.values(x).flat()), ...Object.values(ANYWHERE).flat(), ...Object.values(LAST_TOUR).flat()].map((x) => x[1]);
  assert.equal(new Set(all).size, all.length);
  for (const t of all) assert.doesNotMatch(t, /año pasado|al revés|\{(?!vez|ciudad|rival|cerradas|puesto)\w+\}/, t);
  assert.deepEqual([1, 5, 11, 13, 18, 20, 23, 33].map(ordinal), ['primer', 'quinto', 'undécimo', 'decimotercer', 'decimoctavo', 'vigésimo', 'vigésimo tercer', 'trigésimo tercer']);
  assert.deepEqual([2, 3, 11, 21, 44].map(turn), ['segunda', 'tercera', 'undécima', 'vigésima primera', 'cuadragésima cuarta']);
});

test('cada historia tiene sus quince momentos, y todo lo que dice cabe y se puede decir', () => {
  assert.equal(new Set(STORIES.map((s) => s.id)).size, STORIES.length);
  for (const s of STORIES) {
    assert.equal(s.dates.length, DATES, s.id);
    assert.ok(s.open.includes('pasada') && s.open.length <= 5 && s.open.length >= 4 && s.end.length >= 2 && s.end.length <= 3, s.id);
    for (const d of s.dates) if (!Array.isArray(d)) assert.deepEqual(Object.keys(d), ['high', 'mid', 'low']);
    const lines = [...s.open, ...s.dates.flatMap((d) => (Array.isArray(d) ? d : Object.values(d).flat())), ...s.end].filter((x) => x !== 'pasada');
    for (const [mood, ...rest] of lines) {
      const texts = rest.filter((x) => typeof x === 'string'), { voice } = rest.at(-1);
      if (voice) { assert.ok(texts.length === 1 && !texts[0].includes('{') && voice.startsWith(`${s.id}-`), `se graba tal como se lee: ${texts}`); assert.ok(existsSync(`voice/t-${voice}.m4a`), voice); }
      assert.ok(MOODS.includes(mood), mood);
      for (const t of texts) { assert.ok(t.length <= 165, `${t.length}: ${t}`); assert.match(t, /[.!?…»]$/); assert.doesNotMatch(t, /año pasado|Comodín|Willa|\bcopa\b/i, t); }
      assert.ok(!/\{(tu|quedan|siguiente)\}/.test(texts.at(-1)) || /\{siguiente\}/.test(texts.at(-1)), `sin otra frase para cuando falta: ${texts[0]}`);
    }
    assert.ok(!JSON.stringify(s.dates.at(-1)).includes('{siguiente}'), 'en la última no hay ciudad siguiente');
  }
});

test('las historias van en orden, una por tour terminado, y se cuentan enteras; después, siguen la ruta y los recuerdos', () => {
  const heard = new Set();
  for (const name of ['Ana', '']) for (let seed = 1; seed <= 6; seed++) {
    const p = new Traveller(seed * 10, name).begin().play(), me = known(name);
    for (let n = 0; n < STORIES.length + 2; n++) {
      p.begin().play(seed % 3 ? 0 : 5);
      if (seed % 3 === 0) { const { story } = p.l; p.begin(); assert.equal(p.l.story, story, 'si se dejó a medias, se cuenta de nuevo'); }
      const story = STORIES[n] ?? null, cover = opening(p.l, me);
      assert.deepEqual([p.l.story, cover.number, cover.title], [story?.id ?? null, n + 2, (story ?? PLAIN).title]);
      assert.ok(cover.lines.length >= 3);
      const said = [...cover.lines];
      while (!isOver(p.l)) {
        const d = dateOf(p.l), lines = brief(p.l, me), city = stopsOf(p.l)[d];
        assert.ok(lines.length >= 5 && lines.length <= 7, `${lines.length} líneas`);
        if (story) { const now = story.dates[d], own = Array.isArray(now) ? now : Object.values(now).flat(); assert.equal(lines.filter((x) => own.some(([, t]) => t.replaceAll('{siguiente}', stopsOf(p.l)[d + 1]?.name) === x.text)).length, Array.isArray(now) ? now.length : 1, `${story.id}, fecha ${d + 1}`); }
        if (d === 0) assert.ok(lines[0].text.includes(city.name));
        if (!p.l.past.cities[city.id]) assert.ok(city.sight.some(([, t]) => lines.some((x) => x.text === t)), city.name);
        assert.ok(lines.filter((x) => x.cue || x.voice).length <= 3, 'en el Tour habla poco');
        said.push(...lines);
        p.play(1);
      }
      const end = goodbye(p.l, me);
      assert.equal(end.length, story ? 2 + story.end.length : 3);
      said.push(...end);
      for (const x of said.filter((y) => y.voice)) heard.add(x.voice);
      for (const { text, mood } of said) { assert.ok(!/[{}]|undefined|null|NaN/.test(text), text); assert.ok(text.length <= 175, text); assert.ok(MOODS.includes(mood), mood); }
      // Nada que sólo sea cierto en la primera ruta.
      for (const { text } of said) assert.doesNotMatch(text, /mismas quince ciudades|queda Río|Mi abuela ya recorrió/i, text);
      const { story: kept } = p.album.at(-1);
      assert.equal(kept ?? null, story?.id ?? null);
    }
  }
  assert.deepEqual([...heard].sort(), [...JSON.stringify(STORIES).matchAll(/"voice":"([^"]+)/g)].map((m) => `voice/t-${m[1]}.m4a`).sort(), 'todo lo grabado se oye');
});

test('la última historia vuelve a París y va a las ciudades donde mejor le ha ido a quien juega', () => {
  assert.deepEqual(STORIES.filter((s) => s.home).map((s) => s.id), [STORIES.at(-1).id], 'recuerda a las otras: va al final');
  for (let seed = 1; seed <= 6; seed++) {
    const p = new Traveller(seed * 7).begin().play();
    while (!storyOf(p.begin().l)?.home) p.play();
    const { route } = p.l, dear = dearOf(p.album), avg = (ids) => ids.reduce((a, id) => a + dear[id], 0) / ids.length, rest = Object.keys(dear).filter((id) => !route.includes(id));
    assert.ok(isRoute(route) && route[0] === 'paris');
    assert.ok(avg(route.slice(1)) < avg(rest) - .3, `${avg(route.slice(1))} y ${avg(rest)}`);
    const { spots } = atlasOf(stopsOf(p.l), 2);
    assert.ok(spots.at(-1)[0] - spots[0][0] < 1910, 'siempre hacia el este, una sola vuelta');
  }
});

test('ninguna historia se vuelve a contar como nueva, por muchos tours que pasen, ni se olvida una ciudad', () => {
  for (const left of [0, 3]) { // left: cuántas veces deja un tour a medias antes de cada uno
    const p = new Traveller(5), told = [], been = new Set();
    for (let n = 1; n <= 45; n++) {
      for (let i = 0; i < left; i++) p.begin().play(1);
      const { story, route, past } = p.begin().l;
      if (story) told.push(story);
      assert.ok((route ?? []).every((id) => !been.has(id) || past.cities[id]), `tour ${n}: dice que no conoce una ciudad donde ya estuvo`);
      p.play();
      for (const d of p.album.at(-1).dates) been.add(d.city);
    }
    assert.deepEqual(told, STORIES.map((s) => s.id));
    assert.equal(p.album.filter((t) => t.dates[0].with).length, 30, 'enteros, sólo los últimos');
    assert.deepEqual(cleanAlbum(JSON.parse(JSON.stringify(p.album))), p.album);
    // Otro equipo con una versión de antes sólo guarda los treinta últimos: al juntarse no se pierde nada.
    assert.deepEqual([joinAlbums(p.album, p.album.slice(-30)), joinAlbums(p.album.slice(-30), p.album)], [p.album, p.album]);
  }
});

test('cuando se acaban las historias, la portada se acuerda de una distinta cada vez', () => {
  for (const [mood, text] of OLD) { assert.ok(MOODS.includes(mood) && text.length <= 165, `${text.length}: ${text}`); assert.doesNotMatch(text, /[{}]|año pasado|Comodín|Willa/); }
  const p = new Traveller(4).begin().play(), said = [];
  for (let n = 0; n < STORIES.length + OLD.length; n++) { p.begin(); if (!p.l.story) said.push(OLD.findIndex(([, t]) => opening(p.l, who).lines.some((x) => x.text === t))); p.play(); }
  assert.deepEqual(said, OLD.map((_, i) => i));
});

test('la portada dice cómo terminó el tour anterior sólo si se sabe', () => {
  const p = new Traveller(5).begin().play().begin(), l = p.l, say = (past) => opening({ ...l, past: { ...l.past, ...past } }, who).lines.map((x) => x.text).join(' ');
  assert.match(say({ place: 1 }), /ganaste el tour/);
  assert.match(say({ place: 3 }), /tercer lugar/);
  assert.match(say({ place: 23 }), /vigésimo tercer lugar/i);
  assert.doesNotMatch(say({ place: null }), /lugar|ganaste/);
  assert.match(say({ place: null, over: false }), /a medio camino|por la mitad/);
});

test('se guarda, se lee y se sigue por la misma ruta; una dañada se deja y el tour sigue', () => {
  const p = new Traveller(8).begin().play().begin().play(4), data = copy({ league: p.l, step: 'next' }), back = readSaved(data);
  assert.deepEqual(back.league, p.l);
  assert.equal(describe(back).where, `Fecha 5 de 15, ${cityName(p.l.route[4])}`);
  assert.deepEqual(tripOf(back).cities, p.l.route);
  assert.deepEqual(p.album.at(-1).dates.map((d) => d.city), p.l.route.slice(0, 4));
  for (const bad of [{ route: ['paris'] }, { route: [...p.l.route.slice(1), 'atlantida'] }, { route: 'x' }, { past: null }, { past: {} }]) {
    const { league } = readSaved({ ...copy(data), league: { ...copy(p.l), ...bad } });
    assert.deepEqual([league.route, league.past, idOf(league), dateOf(league)], [undefined, undefined, idOf(p.l), 4]);
    assert.ok(brief(league, who).length >= 4);
  }
});
