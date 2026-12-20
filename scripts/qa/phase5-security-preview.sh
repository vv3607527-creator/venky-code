#!/usr/bin/env bash
set -euo pipefail

# This preview only writes to the disposable hosted checkout.
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux && -n $RUNNER_TEMP ]]
export CI=1

for area in . mobile relay website; do
  echo "::group::BASELINE $area"
  (cd "$area" && npm audit --json) > "$RUNNER_TEMP/baseline-${area//./desktop}.json" || true
  cat "$RUNNER_TEMP/baseline-${area//./desktop}.json"
  echo "::endgroup::"
done
node --input-type=commonjs <<'NODE'
(async () => {
  const https = /^https:\/\/registry\.npmjs\.org\//;
  const fs = require('fs');
  const lock = JSON.parse(fs.readFileSync('mobile/package-lock.json'));
  const base = lock.packages['node_modules/zod'];
  const info = await (await fetch('https://registry.npmjs.org/zod/4.6.7')).json();
  if (info.version !== '4.6.7' || !https.test(info.dist.tarball) || !/^sha512-/.test(info.dist.integrity) ||
      Object.keys(info.dependencies || {}).length || Object.keys(info.peerDependencies || {}).length || !base.dev) {
    throw Error('Unexpected Zod registry metadata or lock entry');
  }
  Object.assign(base,{ version:info.version,resolved:info.dist.tarball,integrity:info.dist.integrity });
  fs.writeFileSync('mobile/package-lock.json',JSON.stringify(lock,null,2)+'\n');
  console.log('ZOD_LOCK_ENTRY '+JSON.stringify(base));
})().catch(e => { console.error(e); process.exitCode=1 });
NODE
git diff --stat
git diff -- mobile/package-lock.json
cd mobile
npm ci --no-audit
npm ls zod eslint-plugin-react-hooks zod-validation-error @expo/cli --all
npm ls zod --omit=dev --all || test $? = 1
node --input-type=module <<'NODE'
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { z } = require('zod/v4');
const { fromError } = require('zod-validation-error/v4');
assert.equal(require('zod/package.json').version,'4.6.7');
const schema = z.object({enabled:z.boolean(), names:z.array(z.string()).max(2)});
assert.deepEqual(schema.parse({enabled:true,names:['fixture']}),{enabled:true,names:['fixture']});
const bad=schema.safeParse({enabled:'yes',names:['one','two','three']});
assert.equal(bad.success,false);
assert.deepEqual(bad.error.issues.map(i=>i.path),[['enabled'],['names']]);
const format=fromError(bad.error);
assert.match(format.message,/enabled/);
assert.match(format.message,/names/);
console.log('ZOD_SCHEMA_AND_FORMAT_PASSED');
const { ESLint } = require('eslint');
const hooks = require('eslint-plugin-react-hooks');
const lint = new ESLint({overrideConfigFile:true,overrideConfig:[{plugins:{'react-hooks':hooks},rules:{'react-hooks/rules-of-hooks':'error','react-hooks/exhaustive-deps':'warn'}}]});
const [good] = await lint.lintText('function Component() { useEffect(() => {}, []); return null; }');
assert.deepEqual(good.messages,[]);
const [invalid] = await lint.lintText('function Component({ready, value}) { if (ready) { useState(0); } useEffect(() => { console.log(value); }, []); return null; }');
assert.deepEqual(invalid.messages.map(x=>[x.ruleId,x.severity]),[
  ['react-hooks/rules-of-hooks',2],['react-hooks/exhaustive-deps',1]
]);
assert.match(invalid.messages[0].message, /conditionally/);
assert.match(invalid.messages[1].message, /missing dependency/);
console.log('REACT_HOOKS_DIAGNOSTICS_PASSED');
NODE
npm run lint
npm run typecheck
npm test
npx --no-install expo config --type public --json > "$RUNNER_TEMP/expo-config.json"
node --input-type=commonjs -e 'const c=require(process.env.RUNNER_TEMP+"/expo-config.json");if(!c.slug)process.exit(1);console.log("EXPO_CONFIG_PASSED",c.slug,c.sdkVersion)'
npx --no-install expo export --platform android --output-dir "$RUNNER_TEMP/metro-android"
npm audit --audit-level=high
cd ../relay
npm ci --no-audit
npm run typecheck
npm test
cd ..
echo '::group::Candidate registry versions'
for spec in 'katex@0.18.2' 'astro@7' 'svgo@4' 'css-select@6' 'css-what@8.1.0' '@expo/fingerprint@0.21' 'glob@13' 'glob@14.0.6' 'minimatch@10' 'minimatch@11.0.8'; do
  echo "$spec"
  npm view "$spec" version dependencies --json | node --input-type=commonjs -e 'let s="";process.stdin.on("data",x=>s+=x);process.stdin.on("end",()=>{if(s){const v=JSON.parse(s); console.log(JSON.stringify(Array.isArray(v)?v.slice(-2):v))}})' || true
done
echo '::endgroup::'
