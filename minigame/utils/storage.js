const restore = require('./restore');
const KEY = 'numberGuess.v1';
let writable = true;

function load() {
  let stored;
  writable = true;
  try {
    stored = wx.getStorageSync(KEY);
  } catch (_) {
    writable = false;
    wx.showToast({ title: '读取失败，本次不覆盖进度', icon: 'none' });
    return restore().state;
  }
  const { state, readOnly, damaged } = restore(stored);
  if (readOnly) {
    writable = false;
    wx.showToast({ title: '新版存档已保留，本次不保存', icon: 'none' });
  }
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
