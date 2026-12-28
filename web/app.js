const $ = id => document.getElementById(id);
const board = document.querySelector('main');
const modal = document.querySelector('dialog');
const sdk = typeof platform === 'undefined' ? null : platform;
const key = 'digitSift.v1';
let lang = 'en';
let t, notice, started = false, locked = true, duplicateDigit;
const storage = {
  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      const result = core.restore(saved);
      if (saved?.lang === 'zh-CN') lang = saved.lang;
      if (result.readOnly) notice = 'noSave';
      else if (result.damaged) notice = 'restored';
      return result.state;
    } catch (_) {
      notice = 'noSave';
      return core.newState();
    }
  },
  save(state) {
    if (notice === 'noSave') return;
    try { localStorage.setItem(key, JSON.stringify({ ...state, lang })); }
    catch (_) { notice = 'noSave'; }
  }
};
const c = new core.Controller(storage, render);
let previousInfo, previousLanguage;

function activity() {
  sdk?.active(started && c.playing && !locked && !c.dialog && !document.hidden);
}

function action(fn) {
  if (locked || c.dialog || !c.playing) return;
  started = true;
  activity();
  fn();
}

function digit(d) {
  action(() => {
    duplicateDigit = c.game.draft.includes(d) ? d : null;
    c.digit(d);
  });
}

function bind(id, fn) {
  $(id).onclick = () => { if (!locked && !c.dialog) fn(); };
}

function makeKeys(id, order, fn) {
  for (const d of order) {
    const button = document.createElement('button');
    button.textContent = d;
    button.onclick = () => fn(d);
    $(id).append(button);
  }
}
makeKeys('keys', core.KEYPAD, digit);
makeKeys('marks', core.DIGITS, d => action(() => c.note(d)));
bind('erase', () => action(() => c.erase()));
function submit() {
  if (c.game.draft) action(() => { duplicateDigit = null; c.submit(); });
}
bind('submit', submit);
bind('clear', () => action(() => c.clearNotes()));
bind('toggle', () => action(() => c.toggleAssist()));
const compact = matchMedia('(orientation:portrait), (max-width:579px) and (min-height:440px)');
function tabs() { $('assist').tabIndex = compact.matches ? 0 : -1; }
tabs();
compact.addEventListener('change', tabs);
bind('assist', () => c.panel('assist'));
bind('past', () => c.panel('history'));
bind('prev', () => c.page(-1));
bind('next', () => c.page(1));
bind('restart', () => c.restart());
bind('again', () => resume(true));
for (const id of ['mode', 'rules', 'stats']) bind(id, () => c.show(id));
bind('lang', () => {
  lang = lang === 'en' ? 'zh-CN' : 'en';
  c.save();
});

async function resume(replay = false) {
  if (locked) return;
  const takeBreak = sdk && (replay || (started && c.dialog === 'pause'));
  if (takeBreak) {
    locked = true;
    board.inert = modal.inert = true;
    document.body.classList.add('busy');
    try { await sdk.resume(); }
    finally {
      document.body.classList.remove('busy');
      locked = board.inert = modal.inert = false;
    }
  }
  if (replay) {
    started = true;
    c.restart();
  } else c.show();
}

$('close').onclick = () => resume();
modal.oncancel = event => { event.preventDefault(); resume(); };
document.addEventListener('visibilitychange', activity);
window.addEventListener('pagehide', () => sdk?.active(false));
window.addEventListener('pageshow', activity);
let tabFocus = false;
window.addEventListener('pointerdown', () => { tabFocus = false; });
window.addEventListener('keydown', event => {
  if (event.key === 'Tab') tabFocus = true;
  else if (event.key !== 'Enter') tabFocus = false;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const k = /^Numpad[0-9]$/.test(event.code) ? event.code.slice(-1) : event.key;
  if (locked || (event.repeat && k !== 'Tab')) return event.preventDefault();
  if (k === 'Escape') {
    event.preventDefault();
    if (c.dialog) resume();
    else if (c.playing) c.show('pause');
    return;
  }
  if (c.dialog) {
    if (k === 'Backspace') event.preventDefault();
    return;
  }
  if (/^[0-9]$/.test(k)) digit(k);
  else if (k === 'Backspace') action(() => c.erase());
  else if (k === 'Enter' && c.playing) {
    if (!c.game.draft && tabFocus && event.target.tagName === 'BUTTON') return;
    submit();
  }
  else if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(k)) return;
  event.preventDefault();
});
document.addEventListener('wheel', e => {
  if (!modal.open || !modal.contains(e.target)) e.preventDefault();
}, { passive: false });

const feedback = row => `<b class="a">${row.a}A</b> <b class="b">${row.b}B</b>`;
function renderClues(info, latest) {
  if (!info) return;
  $('count').textContent = info.count === 1 ? t.only : info.count.toLocaleString(lang) + ' ' + t.codes;
  $('last').innerHTML = latest ? `${t.last} <b>${latest.guess}</b> ${feedback(latest)}` : t.first;
  const tile = (d, n) => {
    const mark = n === info.count ? 0 : n ? 1 : 2;
    return `<span class="m${mark}" aria-label="${d} ${t.legend[mark]}">${d}</span>`;
  };
  $('total').setAttribute('aria-label', t.overall);
  $('total').innerHTML = info.order.map(d => tile(d, info.totals[d])).join('');
  $('rows').innerHTML = info.rows.map((row, i) =>
    `<div><small>${t.places[i]}</small>${row.map(d => tile(d, info.positions[i][d])).join('')}</div>`).join('');
  $('legend').innerHTML = t.legend.map((label, i) => `<span class="m${i}">${label}</span>`).join('');
}

function render() {
  const { game: g, assistEnabled, panel, page } = c.state;
  const { guesses, draft, notes, difficulty } = g;
  const { limit } = core.DIFFICULTIES.find(m => m.id === difficulty);
  t = messages[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t[el.dataset.t]; });
  $('lang').textContent = lang === 'en' ? 'EN' : '中';
  for (const [id, field] of Object.entries({lang:'language',rules:'help',stats:'stats',restart:'restart',prev:'prev',next:'next',close:'close',slots:'pick'})) {
    $(id).setAttribute('aria-label', t[field]);
    $(id).title = t[field];
  }
  $('mode').textContent = t[difficulty] + ' ▾';
  const left = limit - guesses.length;
  $('left').textContent = left;
  if (left === 1) $('left').nextElementSibling.textContent = t.lastTry;
  $('meter').innerHTML = Array.from({ length: limit }, (_, i) => i < guesses.length ? '<i class="used"></i>' : '<i></i>').join('');
  $('meter').setAttribute('aria-label', guesses.length + ' / ' + limit);
  $('meter').title = guesses.length + ' / ' + limit;
  board.classList.toggle('off', !assistEnabled);
  board.classList.toggle('past', panel === 'history');
  $('toggle').setAttribute('aria-checked', assistEnabled);
  $('assist').disabled = !assistEnabled;
  const info = assistEnabled ? c.inference : null;
  if (info !== previousInfo || lang !== previousLanguage) {
    renderClues(info, guesses[guesses.length - 1]);
    previousInfo = info;
    previousLanguage = lang;
  }
  const start = page * core.PAGE_SIZE;
  const historyHTML = guesses.slice(start, start + core.PAGE_SIZE).map((row, i) =>
    `<div><small aria-label="${t.round} ${start+i+1}">#${start+i+1}</small><strong>${row.guess}</strong>${feedback(row)}</div>`).join('')
    || `<small><b class="a">A · ${t.a}</b><br><b class="b">B · ${t.b}</b><br><span class="shortcuts">${t.keyboard}</span></small>`;
  if ($('rounds').innerHTML !== historyHTML) $('rounds').innerHTML = historyHTML;
  $('page').textContent = page + 1 + ' / ' + (core.lastPage(g) + 1);
  $('prev').disabled = !page;
  $('next').disabled = page === core.lastPage(g);
  for (const id of ['keys','marks']) {
    for (const el of $(id).children) {
      const d = el.textContent;
      const auto = id === 'keys' && info?.marks[d];
      el.className = auto === 'in' ? 'm0' : auto === 'out' ? 'm2' : '';
      el.classList.toggle('picked', id === 'keys' && draft.includes(d));
      el.dataset.mark = notes[d] || 0;
      el.disabled = !c.playing;
      el.setAttribute('aria-label', [d, auto && t.legend[{in:0,unknown:1,out:2}[auto]], t.notes, t.marks[notes[d] || 0]].filter(Boolean).join(' '));
    }
  }
  $('clear').disabled = !c.playing || !Object.keys(notes).length;
  $('slots').innerHTML = Array.from({length:4}, (_, i) =>
    `<strong class="${c.playing && i === draft.length ? 'active' : ''}">${(c.playing ? draft : g.answer)[i] || '·'}</strong>`).join('');
  const error = c.error === core.REPEATED || c.repeated ? t.repeated
    : c.error ? (duplicateDigit ? t.duplicate(duplicateDigit) : t.short) : '';
  $('hint').textContent = !c.playing ? t.secret : error || (notice ? t[notice] : draft.length === 4 ? t.ready : t.input);
  $('hint').className = error || notice ? 'warning' : '';
  $('erase').disabled = !draft;
  $('submit').disabled = draft.length < 4;
  $('keys').hidden = $('actions').hidden = !c.playing;
  $('end').hidden = c.playing;
  $('result').textContent = g.status === 'won' ? t.win : t.lost;
  $('answer').textContent = t[difficulty] + ' · ' + guesses.length + ' ' + (guesses.length === 1 ? t.single : t.tries);
  dialog();
  activity();
}

function dialog() {
  const id = c.dialog;
  if (!id) {
    if (modal.open) modal.close();
    return;
  }
  const body = $('body');
  const button = (label, fn, primary = false) => {
    const el = document.createElement('button');
    el.textContent = label;
    el.onclick = fn;
    if (primary) el.className = 'primary';
    body.append(el);
  };
  body.replaceChildren();
  $('heading').textContent = t[{rules:'help', clear:'reset'}[id] || id];
  if (id === 'rules') {
    body.innerHTML = `<p>${t.rules}</p><div class="a">A · ${t.a}</div><div class="b">B · ${t.b}</div>
      <strong>${t.example}</strong><p>${t.how}</p><small class="shortcuts">${t.keyboard}</small>`;
  } else if (id === 'stats') {
    body.innerHTML = '<table><tr>' + t.table.map(h => '<th>'+h+'</th>').join('') + '</tr>' +
      core.DIFFICULTIES.map(({id}) => {
        const { completed, wins, best } = c.state.stats[id];
        return `<tr><td>${t[id]}</td><td>${completed}</td><td>${wins}</td><td>${completed ? Math.round(100*wins/completed)+'%' : '–'}</td><td>${best ?? '–'}</td></tr>`;
      }).join('') + '</table>';
    button(t.reset, () => c.show('clear'));
  } else if (id === 'mode') {
    for (const {id,limit} of core.DIFFICULTIES) {
      const current = id === c.game.difficulty;
      button(t[id] + ' · ' + limit, () => current ? c.show() : c.restart(id), current);
    }
  } else if (id === 'pause') button(t.resume, () => resume(), true);
  else {
    const restart = id === 'restart';
    body.textContent = restart ? t.confirm + ' ' + t[c.nextMode] : t.wipe;
    button(t.cancel, () => c.show());
    button(restart ? t.start : t.reset, () => c.confirm(), true);
  }
  if (!modal.open) modal.showModal();
  $('close').focus();
}

Promise.all([sdk?.ready, document.querySelector('img').decode().catch(() => {})]).then(([api]) => {
  render();
  locked = board.inert = false;
  sdk?.finish(api);
  performance.mark('playable');
});
