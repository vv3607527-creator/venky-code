import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const mobile = fileURLToPath(new URL('../../mobile/', import.meta.url));

// Cover shared Android/iOS code and the web companion even when no emulator runs.
// Match the old switch, persisted state, mock host and controls, not generic sample text.
const activation = /\b(?:EXPO_PUBLIC_VENKYCODE_DEMO|BUILD_DEMO|demoAtStart|demo-on|enterDemo|leaveDemo|seedDemo|demoCall|demo-host)\b/i;
const control = /\b(?:explor(?:e|ing)\s+the\s+demo|leave\s+demo)\b/i;

function* sources(dir) {
  for (const entry of readdirSync(join(mobile, dir), { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['dist', 'node_modules', '__tests__'].includes(entry.name)) yield* sources(path);
    } else if (/\.(?:[cm]?[jt]sx?|html)$/.test(entry.name) && !/\.(test|spec)\./.test(entry.name)) {
      yield path;
    }
  }
}

test('native and web companions exclude legacy demo switches and controls', () => {
  const files = ['app.config.ts', 'app.json', 'eas.json', ...sources('src'), ...sources('pwa')];
  const violations = [];
  for (const path of files) {
    const source = readFileSync(join(mobile, path), 'utf8');
    if (activation.test(source) || control.test(source)) violations.push(path);
  }
  assert.deepEqual(violations, [], 'Demo activation or controls found in ' + violations.join(', '));
});
