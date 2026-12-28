const { DIFFICULTIES, newState, validGame, validStats, lastPage } = require('./game');

// Both adapters keep unreadable or future saves intact.
function restore(stored) {
  const state = newState();
  if (!stored) return { state };
  if (stored.version > 1) return { state, readOnly: true };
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
  return { state, damaged };
}

module.exports = restore;
