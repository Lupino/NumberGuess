const test = require('node:test');
const assert = require('node:assert/strict');
const { codes, candidates, deduce } = require('../minigame/utils/inference');
const { validGuess, score } = require('../minigame/utils/game');

test('5040 unique codes, all feedback buckets retain the true answer', () => {
  assert.equal(new Set(codes).size, 5040);
  assert.equal(codes.length, 5040);
  assert.ok(codes.every(validGuess));
  assert.equal(codes.filter(code => code[0] === '0').length, 504);
  const buckets = new Map();
  for (const answer of codes) {
    const guess = '0214';
    const { a, b } = score(answer, guess);
    const key = a * 10 + b;
    if (!buckets.has(key)) buckets.set(key, new Set(candidates([{ guess, a, b }])));
    assert.ok(buckets.get(key).has(answer));
  }
});

test('public clues, independent frequencies, stable tie breaking and unique solution', () => {
  const clues = [];
  const answer = '0123';
  let pool = codes;
  for (const guess of ['', '1234', '4567', '8901', '0214', '3210', '0124']) {
    if (guess) {
      const { a, b } = score(answer, guess);
      clues.push({ guess, a, b });
      pool = pool.filter(code => {
        const matches = [...guess].filter(d => code.includes(d)).length;
        return matches === a + b && [...guess].filter((d, i) => code[i] === d).length === a;
      });
    }
    const inf = deduce(clues);
    assert.ok(pool.includes(answer));
    assert.deepEqual(candidates(clues), pool);
    assert.equal(inf.count, pool.length);
    const expected = order => order.slice().sort((a, b) => b[1] - a[1]).map(pair => pair[0]);
    const overall = [...'1234567890'].map(d => [d, pool.filter(s => s.includes(d)).length]);
    assert.deepEqual(inf.order, expected(overall));
    for (const [d, n] of overall) {
      assert.equal(inf.totals[d], n);
      assert.equal(inf.marks[d], !n ? 'out' : n === pool.length ? 'in' : 'unknown');
    }
    inf.positions.forEach((counts, i) => {
      const freq = [...'0123456789'].map(d => [d, pool.filter(s => s[i] === d).length]);
      assert.deepEqual(counts, freq.map(pair => pair[1]));
      assert.equal(counts.reduce((a, b) => a + b), pool.length);
      assert.deepEqual(inf.rows[i], expected(freq));
    });
  }
  assert.deepEqual(pool, [answer]);
  assert.equal(deduce([{ guess: '1234', a: 3, b: 1 }]).count, 0);
});
