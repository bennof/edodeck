import { build } from 'esbuild';

// Bundle source modules in memory so tests need no generated dist or TS loader.
export async function load(entry) {
  const result = await build({ entryPoints: [entry], bundle: true, write: false,
    platform: 'node', format: 'esm', target: 'node20' });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
}
