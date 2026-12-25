import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

// Load search-panel.ts directly under Node by replacing its Vite-only CSS and DOM imports.
const source = fs.readFileSync(new URL('../src/search-panel.ts', import.meta.url), 'utf8')
  .replace("import './search-panel.css';\n", '')
  .replace(
    "import { escape, fileIcon, icon } from './dom';",
    `const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const fileIcon = () => '';
const icon = () => '';`,
  );
const { findLiteralRanges, highlight } = await import(`data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(source)).toString('base64')}`);

test('findLiteralRanges finds case-insensitive literal matches without regex interpretation', () => {
  assert.deepEqual(findLiteralRanges('Speed up 100% with index_name and 100%', '100%'), [[9, 13], [34, 38]]);
  assert.deepEqual(findLiteralRanges('Check a.*b literal', 'A.*B'), [[6, 10]]);
  assert.deepEqual(findLiteralRanges('No hit here', '   '), []);
  assert.deepEqual(findLiteralRanges('No hit here', 'missing'), []);
});

test('highlight escapes HTML and wraps matched ranges in mark tags', () => {
  const text = '<script>oauth</script> OAUTH';
  assert.equal(
    highlight(text, findLiteralRanges(text, 'oauth')),
    '&lt;script&gt;<mark>oauth</mark>&lt;/script&gt; <mark>OAUTH</mark>',
  );
});
