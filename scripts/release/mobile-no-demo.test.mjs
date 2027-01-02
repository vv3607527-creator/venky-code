import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const mobile = fileURLToPath(new URL('../../mobile/', import.meta.url));
// Either the mobile-only install or the root release-tool install provides TS.
const ts = createRequire(join(mobile, 'package.json'))('typescript');
const activation = /\b(?:EXPO_PUBLIC_VENKYCODE_DEMO|BUILD_DEMO|buildDemo|demoAtStart|DEMO_FILE|readDemo|demo-on|enterDemo|leaveDemo|seedDemo|demoCall|demo-host)\b/i;
const control = /\b(?:explor(?:e|ing)\s+the\s+demo|leave\s+demo)\b/i;

function containsDemo(path, source) {
  const matches = text => activation.test(text) || control.test(text);
  if (/\.html$/i.test(path)) return matches(source.replace(/<!--[\s\S]*?-->/g, ''));
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
  // Inspect syntax, including JSX and quoted JSON keys. Comments explaining
  // a retired switch and unrelated uses of "demo" must not fail a build.
  function visit(node) {
    if (ts.isIdentifier(node) || ts.isStringLiteralLike(node) || ts.isJsxText(node)
        || ts.isTemplateLiteralToken(node)) {
      if (matches(node.text)) return true;
    }
    if (ts.isPropertyAssignment(node) && node.name.text === 'demo'
        && node.initializer.kind === ts.SyntaxKind.TrueKeyword) return true;
    return ts.forEachChild(node, visit);
  }
  return !!visit(file);
}

function* sources(dir) {
  for (const entry of readdirSync(join(mobile, dir), { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['dist', 'node_modules', '__tests__'].includes(entry.name)) yield* sources(path);
    } else if (/\.(?:[cm]?[jt]sx?|html|json|webmanifest)$/i.test(entry.name) && !/\.(test|spec)\./.test(entry.name)) {
      yield path;
    }
  }
}

test('native and web companions exclude legacy demo switches and controls', () => {
  const files = ['app.config.ts', 'app.json', 'eas.json', 'package.json', ...sources('src'), ...sources('pwa')];
  for (const entry of ['src/app/sign-in.tsx', 'src/connect/client.ts', 'pwa/client.ts', 'pwa/index.html']) {
    assert.ok(files.includes(join(...entry.split('/'))), 'Missing companion entry ' + entry);
  }
  const violations = files.filter(path => containsDemo(path, readFileSync(join(mobile, path), 'utf8')));
  assert.deepEqual(violations, [], 'Demo activation or controls found in ' + violations.join(', '));
});

test('guard detects regressions across Android, iOS, shared config and web', () => {
  for (const [path, source] of [
    ['app.android.ts', 'if (process.env.EXPO_PUBLIC_VENKYCODE_DEMO) start()'],
    ['menu.ios.tsx', '<Text>Explore the demo</Text>'],
    ['entry.ts', 'patch({demo: true})'],
    ['client.ts', 'connect.enterDemo()'],
    ['client.ts', 'await import("../demo-host.ts")'],
    ['settings.tsx', '<Button title="Leave demo" />'],
    ['eas.json', '{"build":{"production":{"env":{"EXPO_PUBLIC_VENKYCODE_DEMO":"1"}}}}'],
    ['worker.js', 'localStorage.getItem("demo-on")'],
    ['index.html', '<button>Exploring the demo</button>'],
  ]) assert.ok(containsDemo(path, source), path);
  assert.equal(containsDemo('app.ts', '// removed enterDemo()\nconst demoText = "demo project"'), false);
  assert.equal(containsDemo('app.tsx', '/* BUILD_DEMO */ const x = <Text>Demo account</Text>'), false);
  assert.equal(containsDemo('app.ts', 'const flags = {demo: false, enterDemoGuide: true}'), false);
  assert.equal(containsDemo('index.html', '<!-- Leave demo --><p>product demo</p>'), false);
});

// Inspect the actual Metro and PWA outputs when supplied by the hosted jobs.
// Hermes string tables are binary and need not have word boundaries.
if (process.env.VENKY_QA_BUNDLE) test('built companion contains no legacy flags or controls', () => {
  const root = process.env.VENKY_QA_BUNDLE;
  const files = readdirSync(root, { recursive: true }).filter(path => /\.(hbc|js|html)$/.test(path));
  assert.ok(files.some(path => /\.(hbc|js)$/.test(path)), 'Missing built companion code');
  for (const path of files) {
    const data = readFileSync(join(root, path));
    for (const marker of ['EXPO_PUBLIC_VENKYCODE_DEMO', 'Explore the demo', 'Exploring the demo', 'Leave demo', 'demo-host', 'demo-on']) {
      assert.ok(!data.includes(marker), 'Legacy demo marker in ' + path);
    }
  }
});
