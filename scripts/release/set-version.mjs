import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root, version, json, cargoLockVersion } from './common.mjs';

export const VERSION_JSON_FILES = Object.freeze([
  'package.json',
  'package-lock.json',
  'src-tauri/tauri.conf.json',
  'packages/npx/package.json',
  'mobile/package.json',
]);

export async function syncVersion(rawVersion, rootDir = root, today = new Date().toISOString().slice(0, 10)) {
  const next = version(rawVersion);
  for (const path of VERSION_JSON_FILES) {
    const absolute = resolve(rootDir, path);
    const value = await json(absolute);
    value.version = next;
    if (value.packages?.['']) value.packages[''].version = next;
    await writeFile(absolute, `${JSON.stringify(value, null, 2)}\n`);
  }
  const appJsonPath = resolve(rootDir, 'mobile/app.json');
  const appJson = await json(appJsonPath);
  if (!appJson.expo || typeof appJson.expo !== 'object') {
    throw new Error('mobile/app.json is missing the expo object.');
  }
  appJson.expo.version = next;
  await writeFile(appJsonPath, `${JSON.stringify(appJson, null, 2)}\n`);

  const cargoPath = resolve(rootDir, 'src-tauri/Cargo.toml');
  const cargo = await readFile(cargoPath, 'utf8');
  const nextCargo = cargo.replace(/(\[package\][\s\S]*?\nversion = )"[^"]+"/, `$1"${next}"`);
  if (nextCargo === cargo && !cargo.includes(`version = "${next}"`)) {
    throw new Error('Could not find [package] version in src-tauri/Cargo.toml.');
  }
  await writeFile(cargoPath, nextCargo);

  const lockPath = resolve(rootDir, 'src-tauri/Cargo.lock');
  const lock = await readFile(lockPath, 'utf8');
  await writeFile(lockPath, cargoLockVersion(lock, next));

  // The website changelog (/changelog) dates each release from this map.
  const datesPath = resolve(rootDir, 'website/src/data/release-dates.json');
  const dates = await json(datesPath);
  await writeFile(datesPath, `${JSON.stringify({ ...dates, [next]: dates[next] ?? today }, null, 2)}\n`);
  return next;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  syncVersion(process.argv[2]).then(
    next => console.log(`Release version set to ${next}. Commit these files, then tag v${next}.`),
    error => { console.error(error.message); process.exitCode = 1; },
  );
}
