const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const out = path.resolve('dist/submission');
fs.mkdirSync(out, { recursive: true });
function archive(dir, name, files) {
  const target = path.join(out, name + '.zip');
  const zip = execFileSync('zip', ['-qX', '-', ...files], { cwd: dir, maxBuffer: 24 * 1024 * 1024 });
  fs.writeFileSync(target, zip);
  execFileSync('unzip', ['-tq', target]);
  console.log(name, zip.length, 'bytes');
}

const game = ['index.html', 'game.js', 'game.css', 'mark.svg'];
archive('dist/web', 'poki-web-demo', game);
archive('dist/poki', 'game-poki', [...game, 'poki.js']);
const shots = ['desktop', 'deduction', 'mobile'].map(s => 'screenshots/' + s + '.png');
for (const shot of shots) {
  if (fs.statSync(path.join('docs/poki', shot)).size > 5 * 1024 * 1024) throw Error('Oversized ' + shot);
}
archive('docs/poki', 'poki-application', [
  'application-en.md', 'application-zh.md', 'submission-checklist.md',
  'sdk-integration.md', 'release-notes.md', ...shots
]);
