const DIFFICULTIES = [
  { id: 'easy', name: '简单', limit: 12 },
  { id: 'classic', name: '经典', limit: 8 },
  { id: 'hard', name: '困难', limit: 6 }
];

function validGuess(value) {
  return typeof value === 'string' && /^\d{4}$/.test(value) && new Set(value).size === 4;
}

function generateAnswer(random = Math.random) {
  const digits = '0123456789'.split('');
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  return digits.slice(0, 4).join('');
}

function score(answer, guess) {
  let a = 0;
  let b = 0;
  for (let i = 0; i < 4; i++) {
    if (answer[i] === guess[i]) a++;
    else if (answer.includes(guess[i])) b++;
  }
  return { a, b };
}

function createGame(difficulty = 'classic', answer = generateAnswer()) {
  if (!DIFFICULTIES.some(item => item.id === difficulty) || !validGuess(answer)) {
    throw new Error('无效的对局设置');
  }
  return { difficulty, answer, guesses: [], status: 'playing', notes: {}, draft: '' };
}

const REPEATED = '这组数字已猜过，请尝试其他组合。';

function submit(game, guess) {
  if (game.status !== 'playing') return { error: '本局已结束，请再来一局' };
  if (!validGuess(guess)) return { error: '请输入 4 个不重复的数字' };
  if (game.guesses.some(row => row.guess === guess)) return { error: REPEATED };
  const result = score(game.answer, guess);
  const guesses = game.guesses.concat({ guess, ...result });
  const limit = DIFFICULTIES.find(item => item.id === game.difficulty).limit;
  return { game: { ...game, guesses, draft: '', status: result.a === 4 ? 'won' : guesses.length >= limit ? 'lost' : 'playing' } };
}

function emptyStats() {
  return Object.fromEntries(DIFFICULTIES.map(item => [item.id, { completed: 0, wins: 0, best: null }]));
}

function newState() {
  return { version: 1, game: createGame(), stats: emptyStats(), assistEnabled: true, panel: 'assist', page: 0 };
}

// The game and its statistics are saved together: an ended game cannot be counted twice.
function applyGuess(state, guess) {
  const result = submit(state.game, guess);
  if (result.error) return result;
  const stats = { ...state.stats };
  if (result.game.status !== 'playing') {
    const item = { ...stats[result.game.difficulty] };
    item.completed++;
    if (result.game.status === 'won') {
      item.wins++;
      item.best = item.best === null ? result.game.guesses.length : Math.min(item.best, result.game.guesses.length);
    }
    stats[result.game.difficulty] = item;
  }
  return { state: { ...state, game: result.game, stats, page: lastPage(result.game) } };
}

const PAGE_SIZE = 4;

function lastPage(game) {
  return Math.max(0, Math.ceil(game.guesses.length / PAGE_SIZE) - 1);
}

// v1 accepted repeated guesses. Keep their original round numbers and cost.
function validGame(game) {
  const mode = game && DIFFICULTIES.find(m => m.id === game.difficulty);
  if (!mode || !validGuess(game.answer) || !Array.isArray(game.guesses) || game.guesses.length > mode.limit) return false;
  let status = 'playing';
  for (const row of game.guesses) {
    if (status !== 'playing' || !row || !validGuess(row.guess)) return false;
    const { a, b } = score(game.answer, row.guess);
    if (row.a !== a || row.b !== b) return false;
    if (a === 4) status = 'won';
  }
  if (status === 'playing' && game.guesses.length === mode.limit) status = 'lost';
  return status === game.status;
}

function validStats(item, limit) {
  return !!item && Number.isSafeInteger(item.completed) && Number.isSafeInteger(item.wins)
    && item.completed >= item.wins && item.wins >= 0
    && (item.wins === 0 ? item.best === null : Number.isInteger(item.best) && item.best >= 1 && item.best <= limit);
}

function validState(state) {
  return !!state && state.version === 1 && validGame(state.game) && !!state.stats
    && DIFFICULTIES.every(({ id, limit }) => validStats(state.stats[id], limit));
}

module.exports = {
  DIFFICULTIES, REPEATED, PAGE_SIZE, lastPage, validGuess, generateAnswer, score,
  createGame, submit, emptyStats, newState, applyGuess, validGame, validStats, validState
};
