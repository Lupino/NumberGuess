const { DIFFICULTIES } = require('./game');
const blue = '#4169e1', white = '#ffffff', muted = '#52698e', ink = '#172f62';

module.exports = function drawSheet(c, { box, text, target, button, badge }, { mid, top, bottom, width }) {
  const kind = c.dialog;
  const titles = { rules: '怎样玩？', mode: '选择难度', stats: '我的战绩', restart: '开始新一局？', clear: '清空所有战绩？' };
  const desired = { rules: 440, stats: 419, mode: 302, restart: 178, clear: 178 };
  const h = Math.min(desired[kind], bottom - top - 8);
  const y = bottom - h - 4;
  const x = mid - width / 2;
  const l = x + 13, w = width - 26;
  const close = () => c.show();
  target(x, top, width, y - top, close);
  box(x, y, width, h, white, 19);
  text(titles[kind], l, y + 25, 18, ink, true, 'left');
  button('×', l + w - 31, y + 9, 31, 31, close, '#eef3fc', ink, 20);
  const by = y + h - 52;
  const half = (w - 8) / 2;

  if (kind === 'rules') {
    const step = (by - y - 55) / 13;
    const row = i => y + 48 + i * step;
    const line = (s, i) => text(s, l, row(i + .5), width < 320 ? 12 : 13, muted, false, 'left');
    line('猜 4 个互不重复的数字，首位可以是 0。', 0);
    line('每次根据 A/B 总数继续推理，4A 获胜。', 1);
    ['A  数字和位置都对', 'B  数字对，位置错'].forEach((s, i) => {
      const sx = l + i * (half + 8);
      box(sx, row(2.1), half, step * 1.35, i ? '#fff0d9' : '#dcf5ec');
      text(s, sx + half / 2, row(2.78), 12, i ? '#8c5b1c' : '#156b52', true);
    });
    box(l, row(3.75), w, step * 3.25, '#f1f5fd');
    text('答案 0123     猜测 0214', l + 9, row(4.5), 14, ink, true, 'left');
    badge(1, true, l + w - 76, row(4.5) - 11, 31, 22);
    badge(2, false, l + w - 40, row(4.5) - 11, 31, 22);
    text('0 位置正确，1 和 2 位置错误，', l + 9, row(5.5), 12, muted, false, 'left');
    text('4 不在答案中，所以得到 1A2B。', l + 9, row(6.4), 12, muted, false, 'left');
    line('简单 12 次 · 经典 8 次 · 困难 6 次。', 7.2);
    line('重复数字或已猜过的组合不扣机会。', 8.15);
    line('辅助只用公开线索，绿色必含，划线排除。', 9.1);
    line('各位按频率排序，不能任意组合。', 10.05);
    line('点笔记数字可切换可能、排除、未标记。', 11);
    line('关闭辅助仍保留笔记，键盘顺序固定。', 11.95);
    button('开始推理', l, by, w, 40, close, blue, white, 14);
  } else if (kind === 'mode') {
    DIFFICULTIES.forEach(({ id, name, limit }, i) => {
      const sy = y + 51 + i * 80;
      const selected = c.game.difficulty === id;
      box(l, sy, w, 70, selected ? '#e8efff' : '#f3f6fc', 13, selected ? blue : '#e0e6f4', selected ? 2 : 1);
      text(name, l + 13, sy + 22, 16, ink, true, 'left');
      text(['更多机会，熟悉推理规则', '原版的标准挑战', '每次猜测都很关键'][i], l + 13, sy + 47, 12, muted, false, 'left');
      text(limit + ' 次', l + w - 15, sy + 35, 19, blue, true, 'right');
      target(l, sy, w, 70, selected ? close : () => c.restart(id));
    });
  } else if (kind === 'stats') {
    text('记录保存在本机，放弃的对局不计入。', l, y + 55, 12, muted, false, 'left');
    const step = (by - y - 71) / 3;
    DIFFICULTIES.forEach(({ id, name, limit }, i) => {
      const sy = y + 71 + step * i;
      const { completed, wins, best } = c.state.stats[id];
      box(l, sy, w, step - 7, '#f5f8fd', 12, '#e0e6f4');
      text(name, l + 12, sy + 16, 14, ink, true, 'left');
      text(limit + ' 次机会', l + w - 12, sy + 16, 12, muted, false, 'right');
      const values = [completed, wins, completed ? Math.round(wins / completed * 100) + '%' : '—', best ? best + ' 次' : '—'];
      values.forEach((v, j) => {
        const cx = l + w * (j + .5) / 4;
        text(v, cx, sy + step * .49, String(v).length > 5 ? 12 : 17, ink, true);
        text(['完成', '获胜', '胜率', '最佳'][j], cx, sy + step * .76, 11, muted);
      });
    });
    button('清空战绩', l, by, w, 40, () => c.show('clear'), '#eef3fc');
  } else {
    const clear = kind === 'clear';
    text(clear ? '已完成的战绩将被清空。' : '当前猜测和笔记将清空。', l, y + 66, 14, muted, false, 'left');
    text(clear ? '当前对局和笔记保留。' : '本局不计入战绩。', l, y + 93, 14, muted, false, 'left');
    button('取消', l, by, half, 40, close, '#eef3fc');
    button(clear ? '确认清空' : '开始新局', l + half + 8, by, half, 40, () => c.confirm(), blue, white);
  }
};
