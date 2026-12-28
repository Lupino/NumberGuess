const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { bundle } = require('../scripts/build');
const native = require('../minigame/utils/game');
const { deduce } = require('../minigame/utils/inference');

test('browser bundle uses native scoring, restoration, settlement and ordered clues', () => {
  const source = bundle();
  assert.doesNotMatch(source, /\b(?:wx|document|window|PokiSDK|localStorage)\b/);
  const web = vm.runInNewContext(source + '\ncore');
  const plain = obj => JSON.parse(JSON.stringify(obj));
  let state = native.newState();
  state.game = native.createGame('hard', '0123');
  const c = new web.Controller({ load: () => web.restore(plain(state)).state, save() {} }, () => {});
  for (const guess of ['0214','3210','4567','0124','1243','0123']) {
    const before = c.inference;
    for (const digit of guess) c.digit(digit);
    assert.equal(c.inference, before);
    c.submit();
    state = native.applyGuess(state, guess).state;
    assert.deepEqual(plain(c.state), state);
    assert.deepEqual(plain(c.inference), deduce(state.game.guesses));
  }
  assert.equal(c.game.status, 'won');
  assert.equal(c.state.stats.hard.wins, 1);
});

async function adapter(sdk) {
  const context = {
    document: {
      documentElement: { classList: { add() {} } },
      createElement: () => ({}),
      head: { append(script) { sdk ? script.onload() : script.onerror(); } }
    },
    window: { PokiSDK: sdk }, setTimeout, clearTimeout
  };
  const api = vm.runInNewContext(fs.readFileSync('web/poki.js', 'utf8') + '\nplatform', context);
  api.finish(await api.ready);
  return api;
}

test('SDK mock keeps pause, duplicate events and ad interruption isolated', async () => {
  const calls = [];
  let done, entered;
  const ad = new Promise(resolve => { entered = resolve; });
  const api = await adapter({
    init: () => calls.push('init'),
    gameLoadingFinished: () => calls.push('loaded'),
    gameplayStart: () => setTimeout(() => calls.push('start'), 0),
    gameplayStop: () => calls.push('stop'),
    commercialBreak: () => new Promise(resolve => { calls.push('break'); done = resolve; entered(); })
  });
  assert.deepEqual(calls, ['init','loaded']);
  api.active(true);
  api.active(true);
  api.active(false);
  api.active(false);
  const pending = api.resume();
  api.active(true);
  await api.resume();
  await ad;
  assert.deepEqual(calls, ['init','loaded','start','stop','break']);
  done(false);
  await pending;
  api.active(true);
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(calls.at(-1), 'start');
});

test('blocked script, failed init or rejected ad never require a successful ad', async () => {
  for (const sdk of [null, { init: () => Promise.reject() }, {
    init() {}, commercialBreak: () => Promise.reject()
  }]) {
    const api = await adapter(sdk);
    api.active(true);
    await api.resume();
    api.active(true);
  }
});
