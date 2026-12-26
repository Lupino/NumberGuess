const { DIFFICULTIES, newState, validGame, validStats, lastPage } = require('./game');
const KEY = 'numberGuess.v1';
let writable = true;

function load() {
  const state = newState();
  let stored;
  writable = true;
  try {
    stored = wx.getStorageSync(KEY);
  } catch (_) {
    writable = false;
    wx.showToast({ title: '读取失败，本次不覆盖进度', icon: 'none' });
    return state;
  }
  if (!stored) return state;
  if (stored.version > 1) {
    writable = false;
    wx.showToast({ title: '新版存档已保留，本次不保存', icon: 'none' });
    return state;
  }
  let damaged = false;
  for (const { id, limit } of DIFFICULTIES) {
    const item = stored.stats && stored.stats[id];
    if (validStats(item, limit)) state.stats[id] = item;
    else damaged = true;
  }
  if (validGame(stored.game)) {
    const g = stored.game;
    const notes = {};
    for (let d = 0; d < 10; d++) {
      const mark = g.notes && g.notes[d];
      if (mark === 1 || mark === 2) notes[d] = mark;
    }
    const draft = g.status === 'playing' && typeof g.draft === 'string'
      && /^\d{0,4}$/.test(g.draft) && new Set(g.draft).size === g.draft.length ? g.draft : '';
    state.game = { ...g, notes, draft };
    const last = lastPage(g);
    state.page = Number.isInteger(stored.page) && stored.page >= 0 && stored.page <= last ? stored.page : last;
  } else damaged = true;
  state.assistEnabled = stored.assistEnabled !== false;
  state.panel = state.assistEnabled && stored.panel !== 'history' ? 'assist' : 'history';
  if (damaged) wx.showToast({ title: '本机数据异常，已恢复可用部分', icon: 'none' });
  return state;
}

function save(state) {
  if (!writable) return false;
  try {
    wx.setStorageSync(KEY, state);
    return true;
  } catch (_) {
    wx.showToast({ title: '保存失败，请检查存储空间', icon: 'none' });
    return false;
  }
}

module.exports = { load, save };
