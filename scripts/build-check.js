// Simple "build" step: verifies every source file compiles and the app module loads.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function collect(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return collect(full);
    return e.name.endsWith('.js') ? [full] : [];
  });
}

const files = collect(path.join(__dirname, '..', 'src'));
files.forEach(f => {
  execSync(`node --check "${f}"`, { stdio: 'inherit' });
  console.log(`OK  ${path.relative(process.cwd(), f)}`);
});

require('../src/app');
console.log(`\nBuild check passed: ${files.length} files verified, app module loads.`);
process.exit(0);
