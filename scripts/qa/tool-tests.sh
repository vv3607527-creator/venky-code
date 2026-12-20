#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && -n $RUNNER_TEMP ]]
cargo test --locked --manifest-path src-tauri/Cargo.toml --lib --no-run
failed=0
check() {
  local log="$RUNNER_TEMP/opt-in-$1"
  cargo test --locked --manifest-path src-tauri/Cargo.toml --lib "$1" -- --ignored --test-threads=1 --show-output >"$log" 2>&1 || failed=1
  grep -E '^test (.* \.\.\. |result:)|^user_version=|^[0-9]+ logs,|^usage provider=|panicked at|^assertion .*failed' "$log" || true
  grep -Eq '^test result: ok. 1 passed' "$log" || failed=1
}
if [[ $RUNNER_OS == macOS ]]; then
  swift -e 'import CoreGraphics; print("Screen capture permission:", CGPreflightScreenCaptureAccess())'
  check signs_a_scratch_bundle
  HOMEBREW_NO_AUTO_UPDATE=1 brew install cameroncooke/axe/axe
  id=$(xcrun simctl list -j devices available | python3 -c '
import json, sys
print([d["udid"] for k, group in json.load(sys.stdin)["devices"].items() if "iOS" in k for d in group if d["name"].startswith("iPhone")][-1])')
  xcrun simctl boot "$id"
  xcrun simctl bootstatus "$id" -b
  check live_booted_simulator_answers_every_call
  check live_agent_loop_sees_points_and_acts
elif [[ $RUNNER_OS == Linux ]]; then
  export VENKYCODE_DB_PATH="$RUNNER_TEMP/fixture.sqlite"
  check opens_the_database_at_venky_db_path
  check opens_the_database_at_venky_db_path
  export CLAUDE_CONFIG_DIR="$HOME/.claude"
  mkdir -p "$CLAUDE_CONFIG_DIR/projects/fixture"
  python3 - <<'PY'
import os,json
sid="0f9d1c4e-6f7a-4b8e-9c2d-3a1b5e7f9d10"
with open(os.environ["CLAUDE_CONFIG_DIR"]+"/projects/fixture/"+sid+".jsonl","x") as log:
    for i,role in enumerate(["user","assistant"]):
        print(json.dumps(dict(type=role,sessionId=sid,cwd=os.getcwd(),timestamp=f"2026-09-20T10:00:0{i}.000Z",message=dict(role=role,content="Fixture log",model="fixture",usage=dict(input_tokens=12,output_tokens=4)))),file=log)
PY
  check live_claude_conversations
  check live_local_logs
  mkdir "$RUNNER_TEMP/bin"
  curl -fsSL https://github.com/jj-vcs/jj/releases/download/v0.48.0/jj-v0.48.0-x86_64-unknown-linux-musl.tar.gz -o "$RUNNER_TEMP/jj.tar.gz"
  echo "8b9f6a597d9c06a6e12cc4462438ce0b19c8bf493344423f8d66a099601ffd2e  $RUNNER_TEMP/jj.tar.gz" | sha256sum --check
  tar xzf "$RUNNER_TEMP/jj.tar.gz" -C "$RUNNER_TEMP/bin"
  export PATH="$RUNNER_TEMP/bin:$PATH" JJ_USER=Fixture JJ_EMAIL=qa@example.invalid
  jj --version
  check live_round_trip
else
  exit 2
fi
exit "$failed"
