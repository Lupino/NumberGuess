const { DIFFICULTIES, REPEATED, lastPage, createGame, applyGuess, emptyStats } = require('./game');
const { deduce } = require('./inference');

class Controller {
  constructor(storage, redraw) {
    this.storage = storage;
    this.redraw = redraw;
    this.state = storage.load();
    this.error = this.repeated ? REPEATED : '';
    this.dialog = '';
    storage.save(this.state);
  }

  get game() { return this.state.game; }
  get playing() { return this.game.status === 'playing'; }
  get repeated() { return this.game.guesses.some(row => row.guess === this.game.draft); }
  get inference() {
    // submit replaces the history array. Draft and note edits leave it intact.
    if (this.clues !== this.game.guesses) {
      this.clues = this.game.guesses;
      this.cached = deduce(this.clues);
    }
    return this.cached;
  }

  save() {
    this.storage.save(this.state);
    this.redraw();
  }

  digit(d) {
    if (!this.playing || typeof d !== 'string' || !/^\d$/.test(d)) return;
    if (this.game.draft.includes(d)) {
      this.error = '数字 ' + d + ' 已输入，请选择其他数字。';
      return this.redraw();
    }
    if (this.game.draft.length >= 4) return;
    this.game.draft += d;
    this.error = this.repeated ? REPEATED : '';
    this.save();
  }

  erase() {
    if (!this.playing || !this.game.draft) return;
    this.game.draft = this.game.draft.slice(0, -1);
    this.error = '';
    this.save();
  }

  submit() {
    if (!this.playing || !this.game.draft) return;
    const result = applyGuess(this.state, this.game.draft);
    if (result.error) {
      this.error = result.error;
      return this.redraw();
    }
    this.state = result.state;
    this.error = '';
    this.save();
  }

  note(d) {
    if (!this.playing || !/^\d$/.test(d)) return;
    const notes = this.game.notes;
    if (notes[d] === 2) delete notes[d];
    else notes[d] = (notes[d] || 0) + 1;
    this.save();
  }

  clearNotes() {
    if (!this.playing) return;
    this.game.notes = {};
    this.save();
  }

  toggleAssist() {
    this.state.assistEnabled = !this.state.assistEnabled;
    this.panel(this.state.assistEnabled ? 'assist' : 'history');
  }

  panel(name) {
    this.state.panel = name === 'assist' && this.state.assistEnabled ? 'assist' : 'history';
    this.save();
  }

  page(delta) {
    this.state.page = Math.max(0, Math.min(lastPage(this.game), this.state.page + delta));
    this.save();
  }

  show(dialog = '') {
    this.dialog = dialog;
    this.redraw();
  }

  restart(id = this.game.difficulty) {
    if (!DIFFICULTIES.some(item => item.id === id)) return;
    const g = this.game;
    this.nextMode = id;
    if (this.playing && (g.guesses.length || g.draft || Object.keys(g.notes).length)) {
      return this.show('restart');
    }
    this.start();
  }

  start() {
    this.state.game = createGame(this.nextMode);
    this.state.page = 0;
    this.error = this.dialog = '';
    this.save();
  }

  confirm() {
    if (this.dialog === 'restart') this.start();
    else if (this.dialog === 'clear') {
      this.state.stats = emptyStats();
      this.dialog = 'stats';
      this.save();
    }
  }
}

module.exports = Controller;
