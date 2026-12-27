import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
for (const [dir, type] of [['esm', 'module'], ['cjs', 'commonjs']]) {
  const target = join(root, dir);
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, 'package.json'), JSON.stringify({ type }, null, 2) + '\n');
}
console.log('Wrote module-type markers for dist/esm and dist/cjs');
