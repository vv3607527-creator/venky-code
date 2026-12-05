import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const directory = new URL('./dist/companion/', import.meta.url);
const files = [
  'index.html',
  'companion.css',
  'companion.js',
  'app.webmanifest',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
];
const urls = files.map(file => file === 'index.html' ? '/companion/' : `/companion/${file}`);
const source = await readFile(new URL('./companion-worker.js', import.meta.url), 'utf8');
const hash = createHash('sha256').update(source);
for (const file of files) {
  const content = await readFile(new URL(file, directory));
  hash.update(`${file}:${content.length}:`).update(content);
}
const revision = hash.digest('hex').slice(0, 20);
const config = `const CACHE = 'venky-companion-${revision}';\nconst FILES = new Set(${JSON.stringify(urls)});\n`;
await writeFile(new URL('sw.js', directory), config + source);
