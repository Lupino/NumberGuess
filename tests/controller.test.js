const test = require('node:test');
const assert = require('node:assert/strict');
const Controller = require('../minigame/utils/controller');
const { newState, createGame, REPEATED } = require('../minigame/utils/game');

function setup() {
  let stored = { ...newState(), game: createGame('classic', '0123') };
  const storage = { load: () => structuredClone(stored), save: s => { stored = structuredClone(s); } };
  return () => new Controller(storage, () => {});
}
function enter(c, digits) { for (const d of digits) c.digit(d); }

test('immediate duplicates, immutable clues during input and different permutations', () => {
  const c = setup()();
  const before = c.inference;
  enter(c, '11');
  assert.equal(c.error, '数字 1 已输入，请选择其他数字。');
  assert.equal(c.game.draft, '1');
  c.submit();
  assert.equal(c.game.guesses.length, 0);
  enter(c, '2345');
  assert.equal(c.game.draft, '1234');
  assert.equal(c.inference, before);
  c.submit(); c.submit();
  assert.notEqual(c.inference, before);
  c.toggleAssist();
  enter(c, '1234');
  assert.equal(c.error, REPEATED);
  c.submit();
  assert.equal(c.game.guesses.length, 1);
  assert.equal(c.game.draft, '1234');
  c.erase(); c.erase();
  assert.equal(c.error, '');
  enter(c, '43'); c.submit();
  assert.deepEqual(c.game.guesses.map(r => r.guess), ['1234', '1243']);
});

test('notes survive panels, paging, unsubmitted input, resume, settlement and stats reset', () => {
  const mount = setup();
  let c = mount();
  c.note('3'); c.note('3'); c.note('0');
  enter(c, '0214'); c.submit();
  assert.deepEqual(c.game.guesses[0], { guess: '0214', a: 1, b: 2 });
  for (const guess of ['3210', '4567', '0124', '1234']) { enter(c, guess); c.submit(); }
  assert.equal(c.state.page, 1);
  enter(c, '01');
  const game = structuredClone(c.game);
  c.toggleAssist(); c.page(-1);
  c.show('rules'); c.show('stats'); c.show();
  c = mount();
  assert.equal(c.state.page, 0);
  assert.equal(c.state.panel, 'history');
  assert.equal(c.state.assistEnabled, false);
  c.page(1); c.toggleAssist();
  assert.equal(c.state.panel, 'assist');
  assert.deepEqual(c.game, game);
  enter(c, '23'); c.submit(); c.digit('4'); c.submit();
  c = mount();
  assert.equal(c.game.status, 'won');
  assert.equal(c.game.draft, '');
  c.show('clear'); c.show();
  assert.deepEqual(c.state.stats.classic, { completed: 1, wins: 1, best: 6 });
  c.show('clear'); c.confirm(); c = mount();
  assert.equal(c.state.stats.classic.completed, 0);
  assert.equal(c.game.status, 'won');
  assert.deepEqual(c.game.notes, { 0: 1, 3: 2 });
  c.restart();
  assert.equal(c.playing, true);
});

test('confirm only meaningful progress, cancel unchanged, abandonment preserves settings', () => {
  for (const progress of ['note', 'input', 'history']) {
    const c = setup()();
    c.toggleAssist();
    if (progress === 'note') c.note('9');
    else if (progress === 'input') c.digit('0');
    else { enter(c, '3210'); c.submit(); }
    const old = structuredClone(c.state);
    for (const mode of ['classic', 'hard']) {
      c.restart(mode);
      assert.equal(c.dialog, 'restart');
      c.show();
      assert.deepEqual(c.state, old);
    }
    c.restart('hard'); c.confirm();
    assert.equal(c.game.difficulty, 'hard');
    assert.equal(c.state.assistEnabled, false);
    assert.equal(c.state.stats.classic.completed, 0);
    assert.deepEqual(c.game.notes, {});
    assert.equal(c.game.draft, '');
    assert.equal(c.game.guesses.length, 0);
    c.restart('easy');
    assert.equal(c.game.difficulty, 'easy');
    c.note('0'); c.note('0'); c.note('0');
    assert.deepEqual(c.game.notes, {});
    c.note('1'); c.clearNotes();
    assert.deepEqual(c.game.notes, {});
  }
});
