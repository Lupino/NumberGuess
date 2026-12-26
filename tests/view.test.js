const test = require('node:test');
const assert = require('node:assert/strict');
const Controller = require('../minigame/utils/controller');
const render = require('../minigame/utils/view');
const { newState, createGame } = require('../minigame/utils/game');

const sizes = [
  [320, 480, 60, 0], [320, 568, 64, 0], [360, 640, 66, 16],
  [375, 645, 64, 0], [375, 667, 64, 0], [390, 700, 76, 24],
  [390, 844, 76, 34], [414, 896, 84, 34], [430, 932, 96, 34]
];

// This checks geometry and hit testing. Font metrics and appearance need actual screenshots.
test('nine windows: stable keypad, accessible history and modal-only hit targets', () => {
  for (const [width, height, top, inset] of sizes) {
    const bottom = height - inset;
    const labels = [];
    const noop = () => {};
    const ctx = {
      beginPath: noop, moveTo: noop, arcTo: noop, closePath: noop, fill: noop, stroke: noop,
      fillRect: noop, createLinearGradient: () => ({ addColorStop: noop }),
      measureText: s => ({ width: s.length * 11 }),
      fillText: (s, x, y) => labels.push({ s, x, y })
    };
    const state = { ...newState(), game: createGame('easy', '0123') };
    const c = new Controller({ load: () => state, save: noop }, noop);
    let targets;
    function draw() {
      labels.length = 0;
      targets = render(ctx, { width, height, top, bottom, left: 0, right: width }, c);
      for (const b of targets) {
        assert.ok(b.x >= 0 && b.x + b.w <= width && b.y >= top && b.y + b.h <= bottom + .01);
        assert.ok(b.w > 0 && b.h > 0);
      }
      for (const t of labels) assert.ok(t.y > top && t.y < bottom && t.x > 0 && t.x < width, t.s);
    }
    function tap(s) {
      const { x, y } = labels.filter(t => t.s.startsWith(s)).pop();
      const hits = targets.filter(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
      assert.equal(hits.length, 1, s);
      hits[0].action();
      draw();
    }
    draw();
    const keys = () => labels.filter(t => t.s !== '✓' && t.s !== '×').slice(-12, -2);
    const original = keys();
    assert.equal(original.map(t => t.s).join(''), '1234567890');
    tap('规则');
    assert.ok(targets.length <= 3);
    tap('开始推理');
    tap('辅助');
    c.note('1');
    for (const s of ['1234', '2345', '3456', '4567', '5678', '6789', '7890', '8901', '9012', '1023', '3210', '0123']) {
      for (const d of s) tap(d);
      assert.deepEqual(keys(), original);
      tap('提交猜测');
    }
    assert.equal(c.game.status, 'won');
    assert.equal(c.state.page, 2);
    tap('上一页'); tap('上一页');
    assert.equal(c.state.page, 0);
    tap('下一页'); tap('下一页');
    assert.equal(c.state.page, 2);
    tap('查看战绩'); tap('清空战绩'); tap('取消');
    assert.equal(c.state.stats.easy.best, 12);
    tap('再来一局');
    assert.equal(c.state.assistEnabled, false);
    assert.deepEqual(keys(), original);
  }
});

test('WeChat entry handles touch cancellation, hide/show, resize and cold start', () => {
  const hooks = {};
  let stored = { ...newState(), game: createGame('classic', '0123') };
  let labels = [];
  const noop = () => {};
  const ctx = {
    setTransform() { labels = []; },
    beginPath: noop, moveTo: noop, arcTo: noop, closePath: noop, fill: noop, stroke: noop,
    fillRect: noop, createLinearGradient: () => ({ addColorStop: noop }),
    measureText: s => ({ width: s.length * 10 }),
    fillText: (s, clientX, clientY) => labels.push({ s, clientX, clientY, identifier: 1 })
  };
  const info = { windowWidth: 390, windowHeight: 844, pixelRatio: 2, safeArea: { top: 47, bottom: 810 } };
  global.wx = {
    createImage: () => ({}), createCanvas: () => ({ getContext: () => ctx }),
    getWindowInfo: () => info, getMenuButtonBoundingClientRect: () => ({ bottom: 76 }),
    getStorageSync: () => structuredClone(stored),
    setStorageSync: (_, s) => { stored = structuredClone(s); }
  };
  for (const key of ['TouchStart', 'TouchEnd', 'TouchCancel', 'WindowResize', 'Hide', 'Show']) {
    wx['on' + key] = fn => { hooks[key] = fn; };
  }
  const mount = () => {
    delete require.cache[require.resolve('../minigame/game')];
    require('../minigame/game');
  };
  const touch = (s, cancel = false) => {
    const touches = [labels.filter(t => t.s.startsWith(s)).pop()];
    hooks.TouchStart({ touches });
    if (cancel) hooks.TouchCancel();
    hooks.TouchEnd({ changedTouches: touches });
  };
  try {
    mount();
    touch('9', true);
    touch('0'); touch('0');
    assert.ok(labels.some(t => t.s === '数字 0 已输入，请选择其他数字。'));
    touch('1'); hooks.Hide(); hooks.Show();
    info.windowHeight = 700;
    hooks.WindowResize();
    assert.ok(labels.every(t => t.clientY > 76 && t.clientY < 700));
    assert.equal(stored.game.draft, '01');
    mount(); touch('2'); touch('3'); touch('提交猜测');
    assert.equal(stored.game.status, 'won');
    hooks.Hide(); mount();
    assert.equal(stored.stats.classic.completed, 1);
  } finally { delete global.wx; }
});
