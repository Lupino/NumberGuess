const { DIFFICULTIES, PAGE_SIZE, REPEATED, lastPage } = require('./game');
const { DIGITS, KEYPAD } = require('./inference');
const drawSheet = require('./sheet');

const ink = '#172f62', muted = '#627594', line = '#e0e6f4', blue = '#4169e1';
const white = '#ffffff', pale = '#eaf0ff', green = '#156b52', mint = '#dcf5ec';
const grey = '#eef1f5', excluded = '#758197', amber = '#8c5b1c';
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

function render(ctx, viewport, c, logo) {
  const { width, height, top, bottom, left, right } = viewport;
  const { panel, assistEnabled, page } = c.state;
  const g = c.game;
  const mode = DIFFICULTIES.find(m => m.id === g.difficulty);
  const used = g.guesses.length;
  const won = g.status === 'won';
  const inf = assistEnabled ? c.inference : null;
  const buttons = [];

  function box(x, y, w, h, fill, radius = 8, stroke, thickness = 1) {
    const r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = thickness;
      ctx.stroke();
    }
  }

  function text(value, x, y, size = 13, color = ink, bold = false, align = 'center') {
    ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value), x, y);
  }

  function strike(x, y, size) {
    ctx.fillStyle = excluded;
    ctx.fillRect(x - size * .39, y - .7, size * .78, 1.4);
  }

  function target(x, y, w, h, action) {
    if (action) buttons.push({ x, y, w, h, action });
  }

  function button(label, x, y, w, h, action, fill = white, color = ink, size = 13, border = line) {
    box(x, y, w, h, fill, 10, border);
    text(label, x + w / 2, y + h / 2, size, color, true);
    target(x, y, w, h, action);
  }

  function badge(value, isA, x, y, w, h) {
    box(x, y, w, h, isA ? mint : '#fff0d9', 5);
    text(value + (isA ? 'A' : 'B'), x + w / 2, y + h / 2, h < 22 ? 12 : 14, isA ? green : amber, true);
  }

  // Allocate the available height, keeping all six bands independent of game state.
  const H = Math.min(920, bottom - top);
  const narrow = right - left <= 350;
  const compact = H < 550;
  const pad = narrow ? 9 : 13;
  const W = Math.min(436, right - left - pad * 2);
  const X = (right + left - W) / 2;
  const R = X + W;
  const mid = X + W / 2;
  const gap = clamp(Math.round((H - 310) / 50), 2, 9);
  const usable = H - 7 * gap;
  const header = clamp(usable * .073, 32, 56);
  const hero = usable * (compact ? .091 : .10);
  const tabs = clamp(usable * .053, 26, 42);
  const notes = usable * .112;
  const entry = usable * (compact ? .353 : .35);
  const board = usable - header - hero - tabs - notes - entry;
  let y = top + (bottom - top - H) / 2 + gap;

  ctx.fillStyle = '#f0f4fe';
  ctx.fillRect(0, 0, width, height);
  drawBrand(y);
  y += header + gap;
  drawStatus(y);
  y += hero + gap;
  drawTabs(y);
  y += tabs + gap;
  box(X, y, W, board, white, 14, line);
  if (panel === 'assist' && inf) drawInference(y);
  else drawHistory(y);
  y += board + gap;
  drawNotes(y);
  y += notes + gap;
  drawEntry(y);
  if (c.dialog) {
    buttons.length = 0;
    ctx.fillStyle = 'rgba(23,47,98,.4)';
    ctx.fillRect(0, 0, width, height);
    drawSheet(c, { box, text, target, button, badge }, { mid, top, bottom, width: W });
  }
  return buttons;

  function drawBrand(y) {
    const h = Math.min(44, header);
    const cy = y + header / 2;
    if (logo) {
      ctx.save();
      box(X, cy - h / 2, h, h, blue, 9);
      ctx.clip();
      ctx.drawImage(logo, X, cy - h / 2, h, h);
      ctx.restore();
    }
    text('经典猜数字游戏', X + h + 7, cy - 6, narrow || compact ? 16 : W > 365 ? 19 : 18, ink, true, 'left');
    text('四位数字 · 逻辑推理', X + h + 7, cy + (compact ? 9 : 11), compact ? 10 : 11, '#52698e', true, 'left');
    const bw = narrow ? 41 : 46;
    const bh = Math.min(38, h - 1);
    button('规则', R - 2 * bw - 5, cy - bh / 2, bw, bh, () => c.show('rules'));
    button('战绩', R - bw, cy - bh / 2, bw, bh, () => c.show('stats'));
  }

  function drawStatus(y) {
    const bg = ctx.createLinearGradient(X, y, R, y + hero);
    bg.addColorStop(0, blue);
    bg.addColorStop(1, '#3659cd');
    box(X, y, W, hero, bg, 13);
    const cy = y + hero / 2;
    const x = X + 9;
    text(c.playing ? '剩余机会' : '已用机会', x, cy, 12, white, false, 'left');
    const n = c.playing ? mode.limit - used : used;
    const end = x + (n > 9 ? 79 : 66);
    text(n, (x + 51 + end) / 2, cy, compact || narrow ? 20 : 23, '#b9efd9', true);
    text('次', end + 8, cy, 12, white);
    const bh = Math.min(36, hero - 6);
    const bx = R - (c.playing ? 111 : 64);
    button(mode.name + ' ﹀', bx, cy - bh / 2, 55, bh, () => c.show('mode'), '#5375df', white, 12, '#89a1ed');
    if (c.playing) button('重开', R - 49, cy - bh / 2, 41, bh, () => c.restart(), '#5375df', white, 12, '#89a1ed');
    const px = end + 21;
    text(c.playing ? '第 ' + (used + 1) + ' / ' + mode.limit + ' 次' : won ? '挑战成功' : '机会用完',
      px, cy - 6, 11, white, true, 'left');
    const step = (bx - px - 6) / mode.limit;
    for (let i = 0; i < mode.limit; i++) {
      box(px + step * i, cy + 5, step - 1.5, 5, i >= used ? '#6b89e7' : g.status === 'lost' ? '#f5bc7f' : '#b9efd9', 2);
    }
  }

  function drawTabs(y) {
    const names = assistEnabled ? ['assist', 'history'] : ['history'];
    box(X, y, names.length * 77 + 4, tabs, '#e4eafa', 10);
    names.forEach((name, i) => {
      const x = X + 2 + 77 * i;
      if (panel === name) box(x, y + 2, 76, tabs - 4, white);
      text(name === 'assist' ? '推理辅助' : '历史记录', x + 38, y + tabs / 2, 13, panel === name ? ink : muted, true);
      target(x, y, 77, tabs, () => c.panel(name));
    });
    const cy = y + tabs / 2;
    const color = assistEnabled ? blue : muted;
    box(R - 92, y, 92, tabs, white, 10, '#cad7f6');
    text('辅助', R - 71, cy, 12, color, true);
    box(R - 54, cy - 8.5, 29, 17, assistEnabled ? blue : '#bdcada', 9);
    box(R - (assistEnabled ? 40 : 52), cy - 6.5, 13, 13, white, 7);
    text(assistEnabled ? '开' : '关', R - 14, cy, 12, color, true);
    target(R - 92, y, 92, tabs, () => c.toggleAssist());
  }

  function drawInference(y) {
    const { count, totals, marks, positions, rows } = inf;
    const inset = compact ? 5 : 8;
    const x = X + inset;
    const w = W - 2 * inset;
    if (!count) {
      text('线索不一致，请核对历史记录', mid, y + board / 2, 14, '#a53d43', true);
      return;
    }
    const head = clamp(board * .17, 21, 36);
    const cy = y + head / 2 + 1;
    const number = String(count).replace(/(\d)(\d{3})$/, '$1,$2');
    text('剩余', x, cy, 12, muted, false, 'left');
    text(number, x + 28, cy, compact ? 17 : 19, blue, true, 'left');
    const length = ctx.measureText(number).width;
    text(count === 1 && board < 174 ? '种 · 唯一解' : '种可能', x + 32 + length, cy, 12, count === 1 ? green : muted, false, 'left');
    const last = g.guesses[used - 1];
    if (last) {
      text('上次', R - inset - 96, cy, 11, muted);
      text(last.guess, R - inset - 65, cy, 13, ink, true);
      badge(last.a, true, R - inset - 44, cy - 9, 21, 18);
      badge(last.b, false, R - inset - 21, cy - 9, 21, 18);
    } else text('等待首次猜测', R - inset, cy, 12, muted, false, 'right');

    const dy = y + head + 1;
    const dh = clamp(board * .19, 26, 48);
    const step = (w + 2) / 10;
    inf.order.forEach((d, i) => {
      const required = marks[d] === 'in';
      const out = !totals[d];
      const color = required ? green : out ? excluded : '#425f91';
      const cx = x + step * i + (step - 2) / 2;
      box(x + step * i, dy, step - 2, dh, required ? mint : out ? grey : '#eef3ff', 5);
      text(d, cx, dy + dh * .31, compact ? 14 : 16, color, true);
      if (out) strike(cx, dy + dh * .31, 15);
      text(required ? '必含' : out ? '排除' : '待定', cx, dy + dh * .78, 10, color);
    });
    const caption = board >= 174;
    const grid = dy + dh + (compact ? 2 : 4);
    const row = (y + board - grid - (caption ? 20 : 2)) / 4;
    const col = (w - 36) / 10;
    rows.forEach((digits, i) => {
      const ry = grid + row * i;
      const center = ry + (row - 2) / 2;
      text('第' + (i + 1) + '位', x, center, compact ? 11 : 12, muted, false, 'left');
      digits.forEach((d, j) => {
        const n = positions[i][d];
        const fixed = n === count;
        const dx = x + 38 + col * j;
        const cx = dx + (col - 2) / 2;
        box(dx, ry, col - 2, row - 2, fixed ? mint : n ? pale : '#f4f6f9', 4);
        text(d, cx, center, row < 20 ? 12 : 14, fixed ? green : n ? '#244b9b' : excluded, true);
        if (!n) strike(cx, center, 13);
      });
    });
    if (caption) text(count === 1 ? '仅剩唯一解' : '各位按可能性排序，不能任意组合', x, y + board - 11, 11, muted, false, 'left');
  }

  function drawHistory(y) {
    const head = clamp(board * .17, 18, 37);
    const footer = lastPage(g) ? clamp(board * .19, 24, 40) : 4;
    const h = (board - head - footer) / PAGE_SIZE;
    const col = [X + 24, X + 51, R - 91, R - 34];
    ['回合', '猜测', 'A 位置对', 'B 位置错'].forEach((s, i) =>
      text(s, col[i], y + head / 2, 11, [muted, muted, green, amber][i], true, i === 1 ? 'left' : 'center'));
    if (!used) {
      text('?   ?   ?   ?', mid, y + board * .39, 19, '#8296bf', true);
      text('先试一组数字，寻找第一条线索', mid, y + board * .60, 13, ink, true);
      text('四位数字互不重复，首位可以是 0', mid, y + board * .79, 12, muted);
    }
    const first = page * PAGE_SIZE;
    g.guesses.slice(first, first + PAGE_SIZE).forEach(({ guess, a, b }, i) => {
      const ry = y + head + i * h;
      if (a === 4) box(X + 4, ry, W - 8, h, mint, 6);
      text(('0' + (first + i + 1)).slice(-2), col[0], ry + h / 2, 12, muted);
      guess.split('').forEach((d, j) => {
        const x = col[1] + j * 27;
        box(x, ry + 1, 24, h - 2, pale, 5);
        text(d, x + 12, ry + h / 2, h < 23 ? 13 : 16, ink, true);
      });
      badge(a, true, col[2] - 24, ry + 1, 48, h - 2);
      badge(b, false, col[3] - 24, ry + 1, 48, h - 2);
    });
    if (!lastPage(g)) return;
    const py = y + board - footer;
    text((page + 1) + ' / ' + (lastPage(g) + 1), mid, py + footer / 2, 12, muted);
    for (const delta of [-1, 1]) {
      const active = page + delta >= 0 && page + delta <= lastPage(g);
      const x = mid + delta * 78;
      text(delta < 0 ? '上一页' : '下一页', x, py + footer / 2, 12, active ? blue : '#98a6bd', true);
      if (active) target(x - 34, py, 68, footer, () => c.page(delta));
    }
  }

  function drawNotes(y) {
    box(X, y, W, notes, white, 13, line);
    const head = Math.max(18, notes * .39);
    text('笔记', X + 8, y + head / 2, 12, ink, true, 'left');
    text('点按切换 · 可能 / 排除 / 取消', X + 41, y + head / 2, 11, muted, false, 'left');
    const clear = c.playing && Object.keys(g.notes).length;
    text('清空', R - 24, y + head / 2, 12, clear ? blue : muted);
    if (clear) target(R - 48, y, 48, head, () => c.clearNotes());
    const w = (W - 12) / 10;
    const h = notes - head - (compact ? 3 : 6);
    DIGITS.split('').forEach((d, i) => {
      const x = X + 6 + i * w;
      const mark = g.notes[d] || 0;
      const cy = y + head + h / 2;
      box(x + 1.5, y + head, w - 3, h, ['#f5f7fb', mint, grey][mark], 5, mark === 1 ? '#56a88c' : line);
      text(d, x + w / 2, cy, compact ? 15 : 16, [ink, green, excluded][mark], true);
      if (mark === 2) strike(x + w / 2, cy, 16);
      if (c.playing) target(x, y + head, w, notes - head, () => c.note(d));
    });
  }

  function drawEntry(y) {
    box(X, y, W, entry, white, 15, line);
    const inset = compact ? 5 : 9;
    const x = X + inset;
    const w = W - 2 * inset;
    const h = entry - 2 * inset;
    const slot = h * .20;
    const hint = clamp(h * .12, 17, 30);
    const action = h * .216;
    const spacing = compact ? 4 : 6;
    const kh = (h - slot - hint - action - 2 * spacing) / 2;
    const sy = y + inset;
    const ky = sy + slot + hint;
    const ay = sy + h - action;
    const value = c.playing ? g.draft : g.answer;
    const sw = (w + 7) / 4;
    for (let i = 0; i < 4; i++) {
      const active = c.playing && i === value.length;
      const bg = !c.playing ? won ? '#b9efd9' : '#f9e6d3' : value[i] || active ? pale : '#f3f6fd';
      box(x + sw * i, sy, sw - 7, slot, bg, 10, active && blue, 1.6);
      text(value[i] || '·', x + sw * i + (sw - 7) / 2, sy + slot / 2, clamp(slot * .64, 20, 30),
        value[i] ? ink : active ? blue : '#9dadc8', true);
    }
    if (!c.playing) {
      text(won ? '猜中了！你用了 ' + used + ' 次推理。' : '机会用完，正确答案如上。再试一次吧！',
        mid, sy + slot + hint, 13, won ? green : amber, true);
      const bw = (w - 8) / 2;
      button('查看战绩', x, ay - kh / 2, bw, action, () => c.show('stats'), pale);
      button('再来一局', x + bw + 8, ay - kh / 2, bw, action, () => c.restart(), blue, white);
      return;
    }
    const error = c.error || (c.repeated ? REPEATED : '');
    const full = value.length === 4;
    text(error || (full ? '可以提交，获取 A / B 线索' : '请选择不重复的数字'),
      mid, sy + slot + hint / 2, 12, error ? '#a53d43' : muted, !!error);
    const step = (w + spacing) / 5;
    KEYPAD.split('').forEach((d, i) => {
      const dx = x + i % 5 * step;
      const dy = ky + (i >= 5 ? kh + spacing : 0);
      const kw = step - spacing;
      const mark = inf && inf.marks[d];
      const selected = value.includes(d);
      const out = mark === 'out';
      const required = mark === 'in';
      box(dx, dy, kw, kh, required ? mint : out ? grey : selected ? '#e1e9ff' : '#eef3ff',
        9, selected ? blue : required ? '#b9dfcf' : line, selected ? 2 : 1);
      text(d, dx + kw / 2, dy + kh / 2, compact ? 19 : 21, required ? green : out ? excluded : ink, true);
      if (out) strike(dx + kw / 2, dy + kh / 2, 20);
      const corner = dx + kw - 9;
      if (required) text('✓', corner, dy + 8, 11, green, true);
      if (g.notes[d] === 1) box(corner - 3, dy + kh - 10, 6, 6, '#dc9a28', 3);
      if (g.notes[d] === 2) text('×', corner, dy + kh - 8, 13, '#ac5349', true);
      if (!full || selected) {
        const extra = spacing / 2;
        target(dx, dy - extra, kw, kh + spacing, () => c.digit(d));
      }
    });
    const bw = (w - 8) / 3;
    const enabled = full && !c.repeated;
    button('⌫ 删除', x, ay, bw, action, value && (() => c.erase()), '#f0f4fd');
    button('提交猜测   →', x + bw + 8, ay, bw * 2, action, enabled && (() => c.submit()),
      enabled ? blue : '#e5ecf9', enabled ? white : '#7688aa', 14);
  }
}

module.exports = render;
