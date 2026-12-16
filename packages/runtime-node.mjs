import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
const require = createRequire(import.meta.url);
const bundle = (pkg, path) =>
  readFileSync(join(dirname(require.resolve(pkg + '/package.json')), path), 'utf8');
/** Shared libraries only. No generated lesson modules or data are cached. */
export function readRuntime(runtime) {
  if (runtime === 'dom') return '';
  if (runtime === 'react')
    return (
      bundle('react', 'umd/react.production.min.js') +
      '\n;\n' +
      bundle('react-dom', 'umd/react-dom.production.min.js')
    );
  if (runtime === 'vue') return bundle('vue', 'dist/vue.runtime.global.prod.js');
  throw new Error('Unsupported runtime');
}
