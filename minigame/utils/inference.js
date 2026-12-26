const { score } = require('./game');

const DIGITS = '0123456789';
const KEYPAD = '1234567890';
const codes = [];
function enumerate(prefix) {
  if (prefix.length === 4) codes.push(prefix);
  else for (const d of DIGITS) if (!prefix.includes(d)) enumerate(prefix + d);
}
enumerate('');
Object.freeze(codes);

function candidates(clues) {
  return codes.filter(code => clues.every(row => {
    const result = score(code, row.guess);
    return result.a === row.a && result.b === row.b;
  }));
}

// Equal counts keep the prototype's base order (keypad overall, 0 first per position).
function rank(counts, order) {
  return order.split('').sort((a, b) => counts[b] - counts[a] || order.indexOf(a) - order.indexOf(b));
}

function deduce(clues) {
  const pool = candidates(clues);
  const count = pool.length;
  const totals = Array(10).fill(0);
  const positions = Array.from({ length: 4 }, () => Array(10).fill(0));
  for (const code of pool) {
    for (let i = 0; i < 4; i++) {
      totals[code[i]]++;
      positions[i][code[i]]++;
    }
  }
  const marks = totals.map(n => !count ? 'unknown' : n === count ? 'in' : n ? 'unknown' : 'out');
  return { count, marks, totals, order: rank(totals, KEYPAD), positions,
    rows: positions.map(counts => rank(counts, DIGITS)) };
}

module.exports = { DIGITS, KEYPAD, codes, candidates, deduce };
