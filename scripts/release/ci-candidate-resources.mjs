import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root } from './common.mjs';

const tauri = resolve(root, 'src-tauri');

export async function verifyDesktopResources(directory) {
  const { bundle } = JSON.parse(await readFile(resolve(tauri, 'tauri.conf.json'), 'utf8'));
  const resources = Object.entries(bundle.resources);
  if (resources.length === 0) throw new Error('Expected desktop notice resources in the Tauri bundle.');
  for (const [source, target] of resources) {
    const [expected, actual] = await Promise.all([
      readFile(resolve(tauri, source)),
      readFile(resolve(directory, target)),
    ]);
    if (!expected.equals(actual)) throw new Error(`Packaged resource differs: ${target}`);
    console.log(`Verified resource: ${target}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  verifyDesktopResources(process.argv[2]).catch(error => { console.error(error.message); process.exitCode = 1; });
}
