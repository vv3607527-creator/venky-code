#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux ]]
export CI=1 ASTRO_TELEMETRY_DISABLED=1 EXPO_NO_TELEMETRY=1
report() {
  node --input-type=commonjs - "$1" <<'NODE'
const fs=require('fs');
const { vulnerabilities={}, metadata }=JSON.parse(fs.readFileSync(process.argv[2]));
console.log('ADVISORY_COUNTS '+JSON.stringify(metadata?.vulnerabilities));
for (const [name, v] of Object.entries(vulnerabilities)) {
  console.log('ADVISORY_ENTRY '+JSON.stringify({name,severity:v.severity,via:v.via.map(x=>typeof x==='string'?x:x.url),fix:v.fixAvailable}));
}
NODE
}
changes() {
  node --input-type=commonjs - "$1" <<'NODE'
const fs=require('fs');
const before=JSON.parse(fs.readFileSync(process.argv[2])).packages;
const after=JSON.parse(fs.readFileSync('package-lock.json')).packages;
for (const path of new Set([...Object.keys(before),...Object.keys(after)])) {
  if (JSON.stringify(before[path])!==JSON.stringify(after[path])) console.log('REVIEW_LOCK '+JSON.stringify([path,before[path]?.version,after[path]??null]));
}
NODE
}
audit() {
  npm audit --json > "$RUNNER_TEMP/current-audit.json" || true
  report "$RUNNER_TEMP/current-audit.json"
}
echo '::group::KaTeX 0.18.2 supported app calls'
cp package-lock.json "$RUNNER_TEMP/root-before.json"
npm install --save-exact --package-lock-only --ignore-scripts --no-audit --no-fund katex@0.18.2
changes "$RUNNER_TEMP/root-before.json"
audit
npm ci --no-audit
npm run build
npm test
echo '::endgroup::'
echo '::group::Astro 7.4.7 and declared range'
(
  cd website
  cp package-lock.json "$RUNNER_TEMP/site-before.json"
  npm install --save-exact --package-lock-only --ignore-scripts --no-audit --no-fund astro@7.4.7
  changes "$RUNNER_TEMP/site-before.json"
  audit
  npm ci --no-audit
  npm run build
  npm view svgo dist-tags --json
  npm view css-select dist-tags --json
  npm view astro@7.5.2 dependencies --json
)
echo '::endgroup::'
echo '::group::Expo glob, minimatch and fingerprint'
(
  cd mobile
  cp package-lock.json "$RUNNER_TEMP/mobile-before.json"
  npm ci --ignore-scripts --no-audit
  npm explain glob
  npm explain minimatch | head -c 12000 || true
  npm explain @expo/fingerprint
  npm update @expo/fingerprint glob minimatch --package-lock-only --ignore-scripts --no-audit --no-fund
  changes "$RUNNER_TEMP/mobile-before.json"
  audit
)
echo '::endgroup::'
