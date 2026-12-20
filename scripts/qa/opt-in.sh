#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux ]]
export VENKYCODE_TEST_CHROME=$(command -v google-chrome)
npx playwright install --with-deps webkit
export VENKYCODE_VSIX_DIR="$RUNNER_TEMP/themes"
export VENKYCODE_BENCH_REPO="$RUNNER_TEMP/sample"
mkdir "$VENKYCODE_VSIX_DIR"
git init -q -b main "$VENKYCODE_BENCH_REPO"
echo activity > "$VENKYCODE_BENCH_REPO/fixture.txt"
git -C "$VENKYCODE_BENCH_REPO" add fixture.txt
git -C "$VENKYCODE_BENCH_REPO" -c user.name=fixture -c user.email=qa@example.invalid commit -qm fixture
python3 - <<'PY'
import zipfile,os,json
with zipfile.ZipFile(os.environ['VENKYCODE_VSIX_DIR']+'/sample.vsix','w') as z:
    z.writestr('extension/package.json',json.dumps(dict(name='fixture',publisher='qa',version='1.0.0',contributes=dict(themes=[dict(label='Test',uiTheme='vs-dark',path='./theme.json')]))))
    z.writestr('extension/theme.json',json.dumps(dict(colors={'editor.background':'#282a36'})))
PY
cargo test --locked --manifest-path src-tauri/Cargo.toml --lib --no-run
failed=0
for test in remote::bench:: real_browser_bootstrap_and_assets live_packages_parse live_local_logs live_installed_agent_update_checks live_open_vsx_install_parses; do
  cargo test --locked --manifest-path src-tauri/Cargo.toml --lib "$test" -- --ignored --test-threads=1 | tee "$RUNNER_TEMP/summary" || failed=1
  grep -Eq 'test result: ok. [1-9]' "$RUNNER_TEMP/summary" || failed=1
done
exit "$failed"
