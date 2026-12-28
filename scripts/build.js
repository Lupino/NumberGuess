const fs = require('node:fs');
const path = require('node:path');

const sources = ['game', 'inference', 'restore', 'controller'];
function bundle() {
  const modules = sources.map(name => {
    const code = fs.readFileSync('minigame/utils/' + name + '.js', 'utf8');
    return "  './" + name + "': (module, require) => {\n" + code + "\n  }";
  });
  return `const core = (() => {
  const modules = {
${modules.join(',\n')}
  };
  const cache = {};
  function require(id) {
    if (!cache[id]) {
      cache[id] = {};
      modules[id](cache[id], require);
    }
    return cache[id].exports;
  }
  return { Controller: require('./controller'), restore: require('./restore'),
    ...require('./game'), ...require('./inference') };
})();`;
}

function build(target) {
  if (!['web', 'poki'].includes(target)) throw Error('Expected web or poki');
  const dir = path.join('dist', target);
  fs.mkdirSync(dir, { recursive: true });
  const read = name => fs.readFileSync('web/' + name, 'utf8');
  const write = (name, data) => fs.writeFileSync(path.join(dir, name), data);
  const sdk = target === 'poki' ? '<script src="./poki.js"></script>' : '';
  write('index.html', read('index.html').replace('<!-- platform -->', sdk));
  write('game.js', ['(() => {', "'use strict';", bundle(), read('locales.js'), read('app.js'), '})();'].join('\n'));
  for (const name of ['game.css', 'mark.svg', ...(sdk ? ['poki.js'] : [])]) write(name, read(name));
}
if (require.main === module) build(process.argv[2]);
module.exports = { bundle, build };
