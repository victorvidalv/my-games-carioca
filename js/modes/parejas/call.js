// La partida a la distancia de cada semana: Parejas con Tessa de compañera. Dos rivales al azar en Difícil, una revancha con los mismos y nada más; salir de la mesa la termina.
// Desde dónde llama, cuánto queda y qué dice lo lleva js/tessa/call.js; aquí está sólo la mesa, y sus reglas en far.js. Es una pieza suelta: sin ella, Parejas sigue igual.
import { Cpu } from '../../ai/cpu.js';
import { PAIRS } from '../../engine/names.js';
import { mateOf, sidesOf } from '../../pairs/teams.js';
import { TEAM } from '../../pairs/ui/index.js';
import { TESSA_ID } from '../../tessa/index.js';
import { askHangUp, farVoice, shoutFar } from '../../tessa/ui/call.js';
import { farewellLine } from '../../tessa/ui/friend.js';
import { resumeGame, sameAgain } from '../game.js';
import { BEST, CALL_CAST, callScenes, newCall, pickFoes } from './far.js';
import { PairsTable } from './table.js';
import { pairTalk } from './talk/index.js';
import { pairEndLines } from './voice.js';

const MATE = mateOf(0);
class CallTable extends PairsTable {
  constructor(root, game, opts) {
    super(root, game, opts, { dialogue: pairTalk({ more: callScenes(opts.call), voices: CALL_CAST }), voices: { [TESSA_ID]: farVoice(opts.call) } });
    this.call = opts.call;
    this.cpus[MATE] = new Cpu(BEST.level, Math.random, BEST.plays);
  }
  get standings() { return super.standings.map((x) => (x.player === MATE ? { ...x, tag: `En ${this.call.trip.place}`, far: true } : x)); }
  mayExit() { return askHangUp(this.call); }
  showFinale(stars, onReveal, said) {
    const { how } = this.outcome;
    this.shout = this.call.shout(how);
    return TEAM.showFinale(this.game, onReveal, stars, said, { again: this.call.rematch, home: 'Despedirme de Tessa', note: farewellLine(this.shout && { text: this.shout.text, pose: how === 'lose' ? 'confio' : 'bravo' }) });
  }
  endLines(how, more) { return pairEndLines(how, more); }
  sayEnd(how, lines) { if (this.shout) shoutFar(this.shout); else super.sayEnd(how, lines); }
}

/** past: su historia (js/week/history.js). El puntaje no se compara: cada uno elige el formato. */
function open(desk, call, past, game, ui) {
  const { state } = game, mark = { pairs: true, call: call.trip.day };
  desk.show(new CallTable(desk.root, game, {
    ui, call,
    onSave: (data) => desk.save(data && { ...data, ...mark }),
    onFinish: (down) => {
      const { day } = call.trip, again = call.isAgain;
      call.ended();
      const sides = sidesOf(state), seats = state.players.map((_, player) => ({ ...sides.find((x) => x.players.includes(player)), player }));
      const own = desk.ended(state, seats, { mate: MATE, own: { down } });
      const story = past.add('llamada', { day, again, won: TEAM.outcome(game).how === 'win', points: sides.find((x) => x.players.includes(0)).total });
      return { said: story ?? own, stars: desk.trophies.win(PAIRS, state, seats.map((x) => x.place)) };
    },
    onExit: (early) => { call.hangUp(); if (early) desk.leave(); desk.exit(); },
    onRematch: async () => { if (!call.rematch) { call.hangUp(); return desk.exit(); } await desk.clear(); call.again(); open(desk, call, past, sameAgain(game)); },
  }));
}

export const farCall = {
  begin(desk, call, past) {
    const foes = pickFoes(desk.trophies.stars[PAIRS], desk.trophies.kept, call.foes);
    call.begin(foes);
    open(desk, call, past, newCall({ me: desk.me(), foes, tally: desk.settings.tally }));
  },
  resume: (desk, call, past, saved) => resumeGame(desk, saved, () => open(desk, call, past, saved.game, saved.ui)),
};
