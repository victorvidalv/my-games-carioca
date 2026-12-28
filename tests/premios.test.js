// Lo que se gana jugando: canciones, nivel, medallas y los premios por abrir. Que nadie pierda nada, que cada premio se abra una sola vez y que todo funcione sin conexión.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { addClaims, cleanClaims } from '../js/rewards/claims.js';
import { DECKS } from '../js/rewards/decks.js';
import { addDeed, cleanDeeds, joinDeeds, readDeeds } from '../js/rewards/deeds.js';
import { listGuests, playedIn } from '../js/rewards/guests.js';
import { levelOf, starsAt, TOP } from '../js/rewards/level.js';
import { listChallenges, TOTAL_MEDALS, wonMedals } from '../js/rewards/medals.js';
import { mergeProgress, sumsOf } from '../js/save/merge.js';
import { nextUp } from '../js/rewards/next-up.js';
import { cleanProgress, describeProgress } from '../js/save/progress.js';
import { Rewards } from '../js/app/rewards.js';
import { cleanStart, FIRST, nextSong, openSongs, settle } from '../js/rewards/songbook.js';
import { bridge, EVERY, steadyStars } from '../js/rewards/steady.js';
import { readAll, replaceAll, tryReplaced } from '../js/save/storage.js';
import { Trophies } from '../js/app/trophies.js';
import { ROAD as RIVALS } from '../js/rewards/unlocks.js';
import { getTheme, ROAD, THEMES } from '../js/audio/songs.js';
import { SCORING } from '../js/engine/scoring.js';

const data = new Map();
globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k) };
const put = (all) => { data.clear(); for (const [k, v] of Object.entries(all)) data.set(k, JSON.stringify(v)); };
/** Abre el juego con eso guardado, como lo hace la app. */
const open = (all) => { if (all) put(all); tryReplaced(() => {}); return new Rewards(new Trophies()); };
/** Le cuenta lo nuevo, como la app: lo muestra y después lo anota. home: en el inicio. */
const show = (rewards, home = true) => { const news = rewards.celebration(home); if (news) rewards.told(news); return news; };
/** Todo lo que le queda por contar, sin esperar a las partidas que siguen. */
const tell = (rewards) => {
  const names = (list) => list.map(({ mode, id }) => `${mode}.${id}`), songs = rewards.newSongs, people = names([...rewards.newPeople, ...rewards.newRivals]);
  for (const song of songs) rewards.told({ prize: { song }, rivals: [] });
  rewards.told({ prize: { people: rewards.newPeople }, rivals: rewards.newRivals });
  return { songs, people };
};
beforeEach(() => data.clear());

const OLD = Object.fromEntries(readdirSync('tests/avances').map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`tests/avances/${f}`, 'utf8'))]));
/** Los mazos que llegaron con los premios: nadie los tenía. */
const NEW_DECKS = ['griegos', 'piratas', 'sultanes', 'mayas'];
const DEVICE = 'carioca.equipo', LEVELS = ['facil', 'normal', 'dificil', 'experto'];
/** Un avance con al menos n estrellas en Individual. */
const withStars = (n) => ({ 'carioca.estrellas': Object.fromEntries(RIVALS.clasica.map((id, i) => [id, LEVELS.slice(0, Math.max(0, Math.min(4, n - i * 4)))]).filter(([, won]) => won.length)) });

// ── Canciones ─────────────────────────────────────────────────────────────

test('se parte con cinco canciones de estilos distintos, y se abren de a una hasta tenerlas todas: primero muy seguido y después siempre al mismo paso', () => {
  assert.equal(openSongs(0).length, FIRST);
  assert.equal(new Set(openSongs(0).map((id) => getTheme(id).style)).size, FIRST);
  assert.deepEqual([...ROAD].sort(), THEMES.map((t) => t.id).sort(), 'todas se abren alguna vez');
  const counts = Array.from({ length: 600 }, (_, n) => openSongs(n).length);
  counts.slice(1).forEach((n, i) => assert.ok(n >= counts[i] && n - counts[i] <= 1));
  assert.deepEqual(counts.slice(0, 8), [5, 6, 6, 6, 7, 7, 7, 8]);
  assert.equal(counts.at(-1), THEMES.length);
  assert.deepEqual([10, 40, 150, 304, 590].map((n) => counts[n]), [9, 14, 24, 38, 64]);
  for (let n = 0; n < counts.length; n++) {
    const next = nextSong(n), left = next?.left;
    if (!next) assert.equal(counts[n], THEMES.length);
    else { assert.ok(left >= 1 && left <= 11 && next.part >= 0 && next.part < 1); assert.equal(openSongs(n + left).length, counts[n] + 1); assert.equal(openSongs(n + left - 1).length, counts[n]); }
  }
});

test('quien ya tenía canciones con la regla de antes no pierde ninguna y sigue con la que toca, sin recuperar partidas', () => {
  for (const games of [0, 1, 2, 7, 30, 61, 116, 200]) {
    const start = settle(undefined, games), had = openSongs(games, start);
    assert.equal(had.length, Math.min(THEMES.length, FIRST + Math.ceil(games / 2)));
    const next = nextSong(games, start);
    if (!next) { assert.equal(had.length, THEMES.length); continue; }
    assert.ok(next.left <= 11, `con ${games} partidas faltan ${next.left}`);
    assert.equal(openSongs(games + next.left, start).length, had.length + 1);
  }
});

test('quien contaba las canciones como hasta la 1.96 las conserva, y la próxima nunca queda más lejos de lo que se le había dicho', () => {
  const at = [1]; // con cuántas partidas se abría cada una
  for (const [many, every] of [[10, 2], [10, 5], [14, 10], [24, 15]]) for (let i = 0; i < many; i++) at.push(at.at(-1) + every);
  for (let games = 0; games <= 600; games++) {
    const had = at.filter((n) => n <= games).length, start = settle(cleanStart({ games: 0, songs: 0 }), games), next = nextSong(games, start);
    assert.equal(openSongs(games, start).length, FIRST + had, `con ${games} partidas`);
    assert.equal(settle(start, games + 40), start, 'se hace una sola vez');
    if (had < at.length) assert.ok(next.left >= 1 && next.left <= at[had] - games, `con ${games} partidas faltaban ${at[had] - games} y ahora ${next.left}`);
    else assert.equal(next, null);
  }
});

test('se abre una canción ganando o perdiendo, en cualquier modo, y se anuncia una sola vez', () => {
  const rewards = open(), told = [];
  for (const [mode, won] of [['clasica', false], ['torneo', true], ['eliminatoria', false], ['invertido', false], ['calle', true], ['clasica', false], ['torneo', false]]) { rewards.finished(mode, won); told.push(tell(rewards).songs); }
  assert.deepEqual(told.map((x) => x.length), [1, 0, 0, 1, 0, 0, 1]);
  assert.deepEqual(told.flat(), ROAD.slice(FIRST, FIRST + 3));
  assert.deepEqual(open().newSongs, [], 'al volver a abrir no se repite');
  assert.deepEqual([rewards.deeds.games, rewards.deeds.won], [7, 2]);
});

test('cada partida da un premio grande o ninguno: primero el personaje, y la canción espera a la que sigue', () => {
  const rewards = open(), arthur = [{ mode: 'clasica', id: 'arthur' }], [first] = ROAD.slice(FIRST);
  rewards.finished('clasica', true);
  rewards.trophies.win('clasica', game(['scarlett', 'charlie']), [1, 2, 3]);
  const closed = open().celebration(true); // cerrado en el podio
  assert.deepEqual([closed.prize, closed.waits, closed.big], [{ people: arthur }, 'song', true], 'al volver a abrirlo falta todo');
  const news = show(rewards);
  assert.deepEqual([news.prize, news.waits, news.progress.stars], [{ people: arthur }, 'song', { from: 0, to: 2 }]);
  assert.ok(!rewards.songs.includes(first), 'todavía no suena');
  assert.deepEqual([rewards.nextSong, show(rewards), show(open())], [1, null, null], 'lo que espera no sale antes de otra partida');
  const again = open();
  again.finished('clasica', true);
  again.trophies.win('clasica', game(['scarlett', 'charlie'], 'normal'), [1, 2, 3]); // abre a otra persona: la canción ya se había prometido
  const next = show(again);
  assert.deepEqual([next.prize, next.waits], [{ song: first }, 'people']);
  assert.ok(again.songs.includes(first));
  again.finished('clasica', false);
  assert.deepEqual([show(again).prize.people.length, again.newPeople], [1, []]);
});

test('sin estrellas, premios ni medallas no hay ventana; en una pausa entre dos partidas sólo se interrumpe por un premio grande', () => {
  const rewards = open();
  assert.equal(show(rewards), null, 'sin jugar no hay nada que decir');
  rewards.finished('clasica', false); show(rewards);
  rewards.finished('clasica', false);
  assert.equal(rewards.celebration(false), null);
  const { big, prize, progress, waits } = show(rewards);
  assert.deepEqual([big, prize, waits, progress.stars, progress.prizes], [false, null, null, { from: 0, to: 0 }, 0]);
  assert.equal(show(rewards), null, 'se dice una vez');
  rewards.finished('clasica', false); show(rewards);
  rewards.finished('clasica', false);
  assert.ok(show(rewards, false).prize.song);
  assert.equal(show(rewards), null, 'lo que ya se contó en la pausa no se repite en el inicio');
});

test('en una vida larga cada premio se cuenta una vez, nunca dos grandes por partida, y la espera es corta', () => {
  const rewards = open(), told = [];
  let queue = 0, k = 3; const int = (n) => (k = (k * 48271) % 2147483647) % n;
  for (let n = 0; n < 250; n++) {
    const people = RIVALS.clasica.filter((id) => rewards.trophies.kept.clasica.includes(id)), cast = [0, 1, 2].map((i) => people[(int(people.length) + i) % people.length]);
    rewards.finished('clasica', true);
    rewards.trophies.win('clasica', game([...new Set(cast)], LEVELS[int(3)]), [1, 2, 3, 4]);
    const { prize } = show(rewards) ?? {};
    assert.equal(show(rewards), null);
    if (prize) told.push(...(prize.song ? [prize.song] : prize.people.map((x) => x.id)));
    queue = Math.max(queue, rewards.newSongs.length + (rewards.newPeople.length ? 1 : 0));
  }
  assert.equal(new Set(told).size, told.length);
  assert.deepEqual(told.filter((id) => ROAD.includes(id)), ROAD.slice(FIRST, rewards.songs.length));
  assert.ok(rewards.songs.length > 30 && RIVALS.clasica.slice(6).every((id) => told.includes(id)));
  assert.ok(queue <= 4, `llegaron a esperar ${queue}`);
});

// ── Personajes ────────────────────────────────────────────────────────────

/** Una partida terminada contra ellos. */
const game = (ids, level = 'facil') => ({ players: [{ cpu: false }, ...ids.map((character) => ({ character, cpu: true, level }))] });

test('el primer torneo de alguien nuevo cuenta como uno, y al terminarlo se anuncia a quien llegó', () => {
  const lost = open();
  lost.trophies.duels('facil', 1, null); lost.trophies.played('eliminatoria');
  assert.deepEqual([playedIn(lost.trophies.guests, 'eliminatoria'), tell(lost).people], [1, ['eliminatoria.paige']]);
  data.clear();
  open().trophies.duels('facil', 2, null); // ganó un duelo y cerró el juego
  const back = open();
  assert.deepEqual([playedIn(back.trophies.guests, 'eliminatoria'), back.newRivals], [0, []], 'a la mitad todavía no llega nadie');
  back.trophies.duels('facil', 3, null); back.trophies.played('eliminatoria');
  assert.deepEqual([playedIn(open().trophies.guests, 'eliminatoria'), tell(open()).people], [1, ['eliminatoria.paige']]);
  assert.deepEqual(open().newRivals, []);
  assert.deepEqual(open().newPeople, [], 'no tiene ventana propia: se presenta cuando toca jugar contra él');
});

test('a quien se le presenta un rival en la mesa ya no se le anuncia', () => {
  const rewards = open();
  rewards.trophies.played('eliminatoria');
  assert.ok(rewards.trophies.debut('paige', 'eliminatoria'));
  assert.deepEqual([rewards.newRivals, open().newRivals], [[], []]);
});

test('con lo guardado en cualquier versión anterior se anuncian sólo los rivales que se le reconocen, y una vez', () => {
  for (const [version, all] of Object.entries(OLD)) {
    const { people } = tell(open(all));
    assert.ok(people.every((x) => /^(eliminatoria|invertido)\./.test(x)), `${version}: ${people}`);
    if (all['carioca.invitados']) assert.deepEqual(people, [], version);
    assert.deepEqual(tell(open()).people, [], version);
  }
});

test('si se juega en dos pestañas, las estrellas de una no borran las de la otra', () => {
  const a = open(), b = open();
  a.trophies.win('clasica', game(['scarlett']), [1, 2]);
  b.trophies.win('clasica', game(['charlie']), [1, 2]);
  a.trophies.duels('facil', 5, { pure: true, sweep: false });
  b.trophies.duels('normal', 5, { pure: false, sweep: false });
  const { stars, feats, kept } = open().trophies;
  assert.deepEqual([stars.clasica.scarlett, stars.clasica.charlie, feats.wins.facil, feats.wins.normal, feats.pure.facil], [['facil'], ['facil'], 1, 1, 1]);
  assert.ok(kept.clasica.includes('arthur'));
});

// ── Nivel ─────────────────────────────────────────────────────────────────

test('el nivel sólo sube con las estrellas, y dice bien cuántas faltan', () => {
  for (let stars = 0, was = 0; stars < 400; stars++) {
    const { level, from, to, left, part } = levelOf(stars);
    assert.ok(level >= was && level <= TOP); was = level;
    if (to === null) { assert.deepEqual([level, left, part], [TOP, 0, 1]); continue; }
    assert.ok(from <= stars && stars < to && part >= 0 && part < 1);
    assert.equal(levelOf(stars + left).level, level + 1);
  }
  assert.deepEqual([1, 2, 3, 4].map(starsAt), [0, 2, 5, 9]);
});

// ── Estrellas por seguir jugando ──────────────────────────────────────────

test('cada cinco partidas terminadas dan una estrella, se gane o se pierda, sin ventana si llega sola', () => {
  const rewards = open(), at = [];
  for (let n = 1; n <= 20; n++) {
    assert.equal(rewards.nextStar, EVERY - (n - 1) % EVERY);
    rewards.finished('clasica', false);
    const { progress, prize, big } = show(rewards);
    if (progress.steady) at.push(n);
    if (n === 5) assert.deepEqual([progress.stars, prize, big], [{ from: 0, to: 1 }, null, false]);
    if (n === 10) assert.ok(big, 'con dos estrellas se sube al nivel 2');
  }
  assert.deepEqual(at, [5, 10, 15, 20]);
  assert.deepEqual([rewards.trophies.total, rewards.trophies.kept.clasica.length], [4, 6], 'los personajes de cada modo se abren con las que se ganan ahí');
});

test('a quien ya jugaba, su próximo mazo no le queda más lejos al cambiar lo que piden, y lo que se le suma no cambia después', () => {
  const was = [0, 8, 16, 28, 42, 60, 80, 105, 130];
  assert.deepEqual(DECKS.slice(1).map((d) => d.was), was.slice(1));
  for (const played of [0, 1, 4, 12, 60, 150, 400, 900]) for (let have = 1; have < DECKS.length; have++) {
    const extra = bridge(DECKS.slice(0, have).map((d) => d.id), played);
    if (!played) assert.equal(extra, 0, 'quien parte de cero juega con los números nuevos');
    else assert.ok(DECKS[have].stars - steadyStars(played) - extra <= was[have] && extra <= 75);
  }
  const old = { [DEVICE]: 'AAAA', ...withStars(20), 'carioca.hazanas': { by: { AAAA: { n: 12, wins: { clasica: 9 }, run: 0, best: 2 } } }, 'carioca.abiertos': { mazos: ['clasico', 'caballeros', 'griegos'] }, 'carioca.premios': { mazos: ['clasico', 'caballeros', 'griegos'], medallas: [], canciones: ROAD.slice(0, 11), ganadas: [], desde: { games: 0, songs: 0 }, turno: { at: 12, owed: false } } };
  const first = open(old).trophies, { total } = first;
  assert.equal(first.ajuste, 36 - 28 - 2);
  assert.ok(DECKS[3].stars - total <= DECKS[3].was - (total - first.ajuste - 2));
  assert.deepEqual([open().trophies.total, open().trophies.ajuste], [total, first.ajuste]);
  const got = cleanProgress(readAll());
  assert.equal(describeProgress(got).stars, total, 'lo mismo que ven los demás');
  assert.equal(describeProgress(cleanProgress(old)).stars, total, 'también antes de actualizar');
});

// ── Medallas ──────────────────────────────────────────────────────────────

const facts = (more) => ({ played: 0, wins: {}, won: 0, best: 0, stars: {}, feats: new Trophies().feats, days: 0, ...more });
test('cada medalla se gana justo al completar lo que pide, y la que se ganó no se pierde aunque después se pida más', () => {
  assert.equal(TOTAL_MEDALS, 27);
  const at = (f, id) => listChallenges(facts(f)).find((c) => c.id === id);
  assert.deepEqual([24, 25, 149, 150, 600].map((played) => at({ played }, 'mesa').won), [0, 1, 1, 2, 3]);
  assert.deepEqual([2, 3, 5, 8].map((best) => at({ best }, 'racha').won), [0, 1, 2, 3]);
  assert.deepEqual([0, 2, 3, 7, 29, 30].map((days) => at({ days }, 'dias').won), [0, 0, 1, 2, 2, 3]);
  const everywhere = (n) => Object.fromEntries(Object.keys(SCORING).map((id) => [id, n]));
  assert.deepEqual([{ clasica: 40 }, everywhere(1), everywhere(8), everywhere(25)].map((wins) => at({ wins }, 'modos').won), [0, 1, 2, 3], 'ganar mucho en uno no completa los demás');
  assert.equal(listChallenges(facts(), ['mesa-plata']).find((c) => c.id === 'mesa').won, 2);
  for (const c of listChallenges(facts({ played: 60, best: 4 }))) assert.ok(c.have <= c.goal && c.about && c.medals.length === 3, c.id);
});

test('las medallas dan estrellas para el nivel y los mazos, y lo ganado con los números de antes se conserva', () => {
  const games = (n) => ({ [DEVICE]: 'AAAA', 'carioca.hazanas': { by: { AAAA: { n, wins: { clasica: 50 }, run: 0, best: 5 } } }, 'carioca.premios': { mazos: ['clasico'], medallas: [], canciones: openSongs(n, settle(undefined, n)) } });
  const rewards = open(games(100)), won = () => rewards.waiting.medallas;
  assert.deepEqual(won(), ['mesa-bronce', 'mesa-plata', 'triunfos-bronce', 'triunfos-plata', 'racha-bronce', 'racha-plata'], 'con 100 partidas y 50 ganadas ya tenía las dos de plata');
  assert.equal(rewards.trophies.total, 9 + 100 / EVERY);
  assert.ok(rewards.trophies.kept.mazos.includes('caballeros'));
  assert.deepEqual([rewards.songs.length, rewards.newSongs], [55, []]);
  for (const id of won()) rewards.claim('medallas', id);
  assert.deepEqual([open().trophies.total, open().waiting.medallas], [29, []], 'abrirlas no cambia las estrellas');
  const later = open();
  later.finished('clasica', false);
  assert.equal(open().trophies.total, 29);
  // A los personajes de cada modo sólo los abren las estrellas que se ganan ahí
  assert.deepEqual(open().trophies.kept.clasica, RIVALS.clasica.slice(0, 6));
});

test('en Logros se abren todos de una vez, y se sabe cuánto queda por descubrir', () => {
  const rewards = open(withStars(20)), before = rewards.left;
  for (let i = 0; i < 3; i++) rewards.finished('clasica', true);
  assert.equal(rewards.left, before - 2, 'una canción y una medalla menos');
  const { mazos, medallas } = rewards.waiting;
  rewards.claim('mazos', ...mazos); rewards.claim('medallas', ...medallas);
  assert.deepEqual([rewards.waiting.count, open().waiting.count, rewards.left], [0, 0, before - 2]);
  assert.equal(open({}).left, 59 + 24 + 12 + 8 + TOTAL_MEDALS);
});

test('los días seguidos dan su medalla en Logros, se avisan sin terminar una partida de Carioca y no se pierden al faltar un día', () => {
  let days = 2;
  const trophies = new Trophies(() => 0, () => days), rewards = new Rewards(trophies), before = trophies.total;
  assert.equal(rewards.celebration(true), null);
  days = 3;
  const { progress, big } = rewards.celebration(true);
  assert.deepEqual([progress.moved.map((x) => [x.challenge.id, x.medal?.metal.id]), progress.stars.to - before, big], [[['dias', 'bronce']], 1, true]);
  assert.ok(rewards.waiting.medallas.includes('dias-bronce'));
  rewards.claim('medallas', 'dias-bronce');
  trophies.counted(); // lo llama la app al terminar el solitario
  days = 0; // aunque lo guardado se perdiera
  assert.equal(new Rewards(new Trophies(() => 0, () => days)).challenges.find((c) => c.id === 'dias').won, 1);
});

// ── Partidas por equipo ───────────────────────────────────────────────────

test('las partidas jugadas sin conexión en dos equipos se suman sin repetirse, en cualquier orden', () => {
  let a = null, b = null;
  for (const won of [true, true, false]) a = addDeed(a, 'AAAA', 'clasica', won);
  for (const won of [true, true, true, true]) b = addDeed(b, 'BBBB', 'invertido', won);
  const both = joinDeeds(a, b);
  assert.deepEqual(readDeeds(both), { games: 7, wins: { clasica: 2, invertido: 4 }, won: 6, best: 4 });
  assert.deepEqual(readDeeds(joinDeeds(joinDeeds(b, a), both)), readDeeds(both));
  const later = addDeed(both, 'AAAA', 'clasica', true);
  assert.equal(readDeeds(joinDeeds(both, later)).games, 8, 'queda lo más nuevo de cada equipo');
});

test('lo dañado no rompe nada', () => {
  for (const bad of [null, 5, 'x', [], { by: 3 }, { by: { AAAA: { n: -1 }, 'no vale': { n: 2 }, BBBB: null, CCCC: { n: 2, wins: { clasica: 'x' }, run: 9 } } }]) {
    const { games, best } = readDeeds(bad);
    assert.ok(Number.isInteger(games) && Number.isInteger(best));
    put({ 'carioca.hazanas': bad, 'carioca.premios': bad });
    const rewards = open(); // con lo dañado se abre igual, y se puede seguir
    rewards.finished('clasica', true);
    assert.ok(rewards.songs.length >= FIRST && rewards.waiting.count >= 0);
  }
  assert.deepEqual(cleanClaims({ mazos: ['a', 'a', 3], medallas: 'x' }), { mazos: ['a'], medallas: [], canciones: [] });
  assert.deepEqual(cleanDeeds({ by: { AAAA: { n: 3, wins: {}, run: 4, best: 1 } } }).by.AAAA.best, 4);
});

// ── Premios por abrir ─────────────────────────────────────────────────────

test('un mazo ganado queda por abrir, se abre una vez y ya se puede usar aunque no se haya abierto', () => {
  const only = (n) => ({ ...withStars(n), 'carioca.abiertos': { mazos: ['clasico'] } }), bonus = open(only(DECKS[1].stars)).trophies.total - DECKS[1].stars; // la medalla que dan esas mismas estrellas
  const rewards = open(only(DECKS[1].stars - 1 - bonus));
  assert.deepEqual(rewards.waiting.mazos, []);
  data.set('carioca.estrellas', JSON.stringify(withStars(DECKS[1].stars)['carioca.estrellas']));
  const now = open();
  assert.deepEqual(now.waiting.mazos, [DECKS[1].id]);
  assert.ok(now.trophies.kept.mazos.includes(DECKS[1].id));
  now.claim('mazos', DECKS[1].id);
  assert.deepEqual([now.waiting.mazos, open().waiting.mazos], [[], []]);
});

test('la medalla de una racha queda por abrir, y el aviso cuenta sólo lo de la última partida', () => {
  const rewards = open();
  assert.equal(show(rewards), null, 'sin terminar una partida no hay aviso');
  rewards.finished('clasica', true); rewards.finished('clasica', true);
  assert.equal(show(rewards).progress.prizes, 0);
  rewards.finished('clasica', true);
  const { moved, prizes, stars } = show(rewards).progress, streak = moved.find((m) => m.challenge.id === 'racha');
  assert.deepEqual([prizes, streak.medal.id, stars.from, stars.to], [1, 'racha-bronce', 0, 1]);
  assert.equal(moved.find((m) => m.challenge.id === 'mesa').from, 2);
  assert.deepEqual(rewards.waiting.medallas, ['racha-bronce']);
  assert.equal(show(rewards), null);
  rewards.claim('medallas', 'racha-bronce');
  assert.equal(open().waiting.count, 0);
});

test('el aviso cuenta el premio nuevo aunque recién se haya abierto otro', () => {
  const rewards = open();
  for (let i = 0; i < 3; i++) rewards.finished('clasica', true);
  assert.equal(show(rewards).progress.prizes, 1);
  rewards.claim('medallas', 'racha-bronce');
  rewards.finished('clasica', true); rewards.finished('clasica', true);
  assert.deepEqual([show(rewards).progress.prizes, rewards.waiting.medallas], [1, ['racha-plata']]);
});

test('Online suma como los demás: partidas, estrellas, canciones y nivel; pero no se propone a quien no lo juega', () => {
  const rewards = open(), rival = () => nextUp(open()).find((x) => x.kind === 'rival');
  assert.notEqual(rival().mode, 'calle');
  rewards.finished('calle', true);
  assert.deepEqual([rewards.deeds.won, rewards.newSongs.length], [1, 1]);
  put({ 'carioca.estrellas.calle': { howard: ['facil', 'normal'] } });
  assert.deepEqual([open().trophies.total, open().level.level, rival().mode, rival().note], [2, 2, 'calle', 'Falta 1 estrella en Online']);
});

test('siempre hay una meta a la vista, hasta tenerlo todo', () => {
  assert.deepEqual(nextUp(open()).map((x) => x.kind), ['song', 'rival', 'deck', 'medal']);
  for (const all of Object.values(OLD)) for (const x of nextUp(open(all))) assert.ok(x.title && x.note && !/NaN|undefined|-\d/.test(`${x.note} ${x.part ?? 0}`), x.note);
});

// ── Versiones anteriores y dos equipos ────────────────────────────────────

test('con lo guardado en cualquier versión anterior nadie pierde nada: conserva estrellas, personajes y mazos, y no se le regalan los que ya tenía', () => {
  for (const [version, all] of Object.entries(OLD)) {
    if (all['carioca.hazanas']) continue; // ya tenía premios: la prueba que sigue
    put(all);
    const before = new Trophies(), rewards = open(all);
    assert.deepEqual([rewards.trophies.total, rewards.trophies.kept], [before.total, before.kept], version);
    assert.deepEqual(rewards.waiting.mazos, rewards.trophies.kept.mazos.filter((id) => NEW_DECKS.includes(id)), version);
    assert.ok(rewards.level.level >= 1);
    assert.equal(rewards.songs.length, FIRST, 'todos parten con cinco canciones');
    assert.deepEqual(rewards.newSongs, []);
    for (const [key, value] of Object.entries(all)) if (!/abiertos|estrellas|logros/.test(key)) assert.deepEqual(JSON.parse(data.get(key)), value, `${version}: ${key}`);
  }
});

test('lo guardado desde que hay premios sigue igual: las canciones, las medallas y los mazos abiertos', () => {
  const since = Object.entries(OLD).filter(([, all]) => all['carioca.hazanas']);
  assert.ok(since.length);
  for (const [version, all] of since) {
    const rewards = open(all), { canciones, medallas, mazos } = all['carioca.premios'];
    assert.deepEqual(rewards.newSongs, [], version);
    assert.ok(canciones.every((id) => rewards.songs.includes(id)), `${version}: a nadie se le cierra una canción`);
    assert.ok([...mazos, ...medallas].every((id) => ![...rewards.waiting.mazos, ...rewards.waiting.medallas].includes(id)), version);
    assert.ok(mazos.every((id) => rewards.trophies.kept.mazos.includes(id)), version);
  }
});

test('un premio abierto en un equipo no vuelve a aparecer por abrir en el otro, ni una canción ya anunciada', () => {
  const one = { ...withStars(20), [DEVICE]: 'AAAA' };
  const a = open(one);
  for (let i = 0; i < 4; i++) a.finished('clasica', true);
  tell(a);
  const { mazos, medallas } = a.waiting;
  assert.deepEqual([mazos, medallas.includes('racha-bronce')], [['griegos'], true]);
  a.claim('mazos', 'griegos');
  for (const id of medallas) a.claim('medallas', id);
  const mine = cleanProgress(readAll()), songs = a.songs;
  const b = open({ [DEVICE]: 'BBBB' }); // un equipo nuevo, que además jugó algo sin conexión
  b.finished('torneo', false);
  tell(b);
  const theirs = cleanProgress(readAll());
  for (const [x, y] of [[mine, theirs], [theirs, mine]]) for (const sums of [null, sumsOf(mine), sumsOf(theirs)]) {
    replaceAll(mergeProgress(x, y, sums));
    const both = open();
    assert.equal(both.waiting.count, 0);
    assert.equal(both.deeds.games, 5);
    assert.ok(songs.every((id) => both.songs.includes(id)));
    assert.deepEqual(both.newSongs, []);
  }
});

test('un equipo nuevo que toma un avance de antes de los premios no recibe de regalo los mazos que ya tenía', () => {
  open({ [DEVICE]: 'BBBB' });
  const fresh = cleanProgress(readAll()), before = cleanProgress(OLD['1.72']);
  before['carioca.abiertos'] = { ...before['carioca.abiertos'], mazos: ['clasico', 'caballeros', 'nordicos'] };
  for (const sums of [null, sumsOf(before), sumsOf(fresh)]) for (const [x, y] of [[fresh, before], [before, fresh]]) {
    replaceAll(mergeProgress(x, y, sums));
    const rewards = open();
    assert.ok(rewards.trophies.kept.mazos.includes('nordicos'));
    assert.ok(rewards.waiting.mazos.every((id) => NEW_DECKS.includes(id)));
  }
});

test('si al juntar dos equipos se abre alguien, se anuncia; los que ya estaban en cualquiera de los dos, no', () => {
  const a = open({ [DEVICE]: 'AAAA' });
  a.trophies.win('clasica', game(['scarlett']), [1, 2]); a.finished('clasica', true); tell(a);
  const mine = cleanProgress(readAll()), b = open({ [DEVICE]: 'BBBB' });
  b.trophies.win('clasica', game(['charlie']), [1, 2]); b.finished('clasica', true); tell(b);
  const theirs = cleanProgress(readAll());
  replaceAll(mergeProgress(mine, theirs, null));
  assert.deepEqual(tell(open()).people, ['clasica.arthur']);
  // Un equipo nuevo toma un avance de cualquier versión: los que esa persona ya tenía no son novedad
  for (const [version, all] of Object.entries(OLD)) {
    if (!all['carioca.abiertos']) continue;
    open({ [DEVICE]: 'BBBB' });
    const fresh = cleanProgress(readAll()), old = cleanProgress(all);
    put(all); const guests = tell(open()).people; // los mismos que se le anuncian al actualizar su equipo
    for (const [x, y] of [[fresh, old], [old, fresh]]) { replaceAll(mergeProgress(x, y, null)); assert.deepEqual(tell(open()).people, guests, version); }
  }
});

test('juntarse con un equipo sin actualizar no olvida los torneos y las fechas que ahí se habían jugado', () => {
  const old = cleanProgress(OLD['1.72']), expected = ['eliminatoria', 'invertido'].map((mode) => playedIn(open(OLD['1.72']).trophies.guests, mode));
  assert.deepEqual(expected, [3, 9]);
  const fresh = open({ [DEVICE]: 'BBBB' });
  fresh.trophies.played('invertido');
  const mine = cleanProgress(readAll());
  for (const [x, y] of [[mine, old], [old, mine]]) { replaceAll(mergeProgress(x, y, null)); assert.deepEqual(['eliminatoria', 'invertido'].map((mode) => playedIn(open().trophies.guests, mode)), [3, 10]); }
});

test('un mazo que llega en una versión nueva sí queda por abrir', () => {
  const rewards = open({ ...withStars(60), 'carioca.abiertos': { mazos: ['clasico'] }, 'carioca.premios': { mazos: ['clasico'], medallas: [], canciones: [] } });
  assert.deepEqual(rewards.waiting.mazos, DECKS.filter((d) => d.stars && d.stars <= rewards.trophies.total).map((d) => d.id));
  assert.deepEqual(addClaims(cleanClaims({}), 'mazos', ['x', 'x']).mazos, ['x']);
});

test('el estilo de los premios no toca la mesa: ninguna clase suya se llama igual que una de ella', () => {
  const lead = (f) => new Set([...readFileSync(f, 'utf8').replace(/\/\*.*?\*\//gs, '').matchAll(/(?:^|[{},])\s*\.([\w-]+)(?=[^{}]*\{)/g)].map((m) => m[1]));
  const table = lead('css/table.css'), mine = [...lead('css/rewards.css')];
  assert.ok(table.has('who') && mine.includes('crest'));
  assert.deepEqual(mine.filter((name) => table.has(name)), []);
});

test('juntar un equipo actualizado con uno sin actualizar no quita canciones, medallas ni rivales, en ningún orden', () => {
  const had = (rewards) => ({ songs: [...rewards.songs, ...rewards.newSongs], medals: wonMedals(rewards.challenges), guests: ['eliminatoria', 'invertido'].flatMap((mode) => listGuests(rewards.trophies.guests, mode).filter((x) => x.open).map((x) => x.id)) });
  for (const [version, all] of Object.entries(OLD)) {
    const old = cleanProgress(all), before = had(open(all)), rewards = open({ [DEVICE]: 'BBBB' });
    rewards.finished('clasica', true); show(rewards);
    const mine = cleanProgress(readAll()), own = had(open());
    for (const [x, y] of [[mine, old], [old, mine]]) {
      replaceAll(mergeProgress(x, y, null));
      const both = had(open());
      for (const kind of ['songs', 'medals', 'guests']) assert.deepEqual([...before[kind], ...own[kind]].filter((id) => !both[kind].includes(id)), [], `${version}: ${kind}`);
      assert.deepEqual(had(open()), both, 'al volver a abrir queda igual');
    }
  }
});
