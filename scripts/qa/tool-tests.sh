#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && -n $RUNNER_TEMP ]]
if [[ ${LAB:-} != sim-isolated && ${LAB:-} != sim-phone-isolated && ${LAB:-} != sim-host-control && ${LAB:-} != sim-headless && ${LAB:-} != sim-duo-headless ]]; then
  cargo test --locked --manifest-path src-tauri/Cargo.toml --lib --no-run
fi
failed=0
check() {
  local log="$RUNNER_TEMP/opt-in-$1"
  cargo test --locked --manifest-path src-tauri/Cargo.toml --lib "$1" -- --ignored --test-threads=1 --show-output >"$log" 2>&1 || failed=1
  grep -E '^test (.* \.\.\. |result:)|^user_version=|^[0-9]+ logs,|^usage provider=|panicked at|^assertion .*failed' "$log" || true
  if ! grep -Eq '^test result: ok. 1 passed' "$log"; then
    failed=1
    # Only these tests read a fresh local simulator with system apps and synthetic data.
    case "$1" in
      live_booted_simulator*|live_agent_loop*|live_duo*)
        grep -E 'called .*Err|^cycle |^Open: |^Closed: |^Settings on the inner display' "$log" | cut -c1-400 || true
        ;;
    esac
    # Never print provider payloads, CLI configuration or keychain material.
    python3 - "$log" <<'PY'
import re,sys
s=open(sys.argv[1]).read()
terms=['refused','input','could not be found','item','interaction','allowed','keychain','errsecinternalcomponent','chain','trust','signer','root','unrecognized','osstatus','entitlements','timestamp','specified','timed out','timeout','not found','failed','unavailable','missing','invalid','not signed in','permission','denied','untrusted','security','keychain','codesign','openssl','import','certificate','identity','passphrase','mac verification','axe','button','home','simulator','device','argument','usage','settings','model','no models','no available','catalog','connection','process','exit','killed','terminated','authentication','sign in','login','parse','decode','command','empty','config','stream','service','xpc','transport','unknown']
for line in s.split('panicked at')[-1].splitlines()[1:4]:
    if 'Err' in line and 'panicked' not in line:
        for hint in ['Pi exited','Pi sent','Pi closed','Pi model','Pi discovery','OpenCode model','did not','CLI','unavailable','empty','no models','error']:
            if hint in line: print('Known error indicator:',hint)
    print('Diagnostic terms:',*re.findall(r'\b(?:'+'|'.join(terms)+r')\b',line.lower())[:18])
PY
  fi
}
if [[ $RUNNER_OS == macOS && ( ${LAB:-} == sim-isolated || ${LAB:-} == sim-phone-isolated || ${LAB:-} == sim-host-control || ${LAB:-} == sim-headless || ${LAB:-} == sim-duo-headless ) ]]; then
  # Use the dedicated iOS 27.1 Duo runtime on this disposable host.
  if [[ $LAB == sim-headless || $LAB == sim-duo-headless ]]; then
    export DEVELOPER_DIR=/Applications/Xcode_27.1.app/Contents/Developer
    [[ -d "$DEVELOPER_DIR" ]] || { echo '::error::Xcode 27.1 unavailable'; exit 1; }
  fi
  case "$QA_SIM_CASE" in
    live_booted_simulator_answers_every_call|live_agent_loop_sees_points_and_acts) family=phone ;;
    live_duo_folds_shows_both_displays_and_taps_the_inner_one|live_duo_taps_by_label_and_point_on_the_inner_display) family=duo ;;
    *) echo 'Unknown simulator case'; exit 2 ;;
  esac
  xcodebuild -version
  sw_vers
  uname -m
  echo "Console user: $(stat -f %Su /dev/console), runner user: $(id -un)"
  swift -e 'import ApplicationServices; import CoreGraphics; print("Screen capture permission:", CGPreflightScreenCaptureAccess()); print("Host Accessibility trust:", AXIsProcessTrusted())'
  echo "Runner job slot: ${GITHUB_JOB:-unknown}; CPU count: $(sysctl -n hw.logicalcpu)"
  echo "Installed Xcode bundles:"
  find /Applications -maxdepth 1 -name 'Xcode*.app' -print
  HOMEBREW_NO_AUTO_UPDATE=1 brew install cameroncooke/axe/axe
  axe --version
  bounded() {
    python3 - "$@" <<'PY'
import os,signal,subprocess,sys
seconds,*args=sys.argv[1:]
process=subprocess.Popen(args,start_new_session=True)
try:
    sys.exit(process.wait(timeout=int(seconds)))
except subprocess.TimeoutExpired:
    print(f"Timed out after {seconds}s: {' '.join(args)}",file=sys.stderr,flush=True)
    try:
        os.killpg(process.pid,signal.SIGKILL)
    except ProcessLookupError:
        pass
    process.wait()
    sys.exit(124)
PY
  }
  developer=${DEVELOPER_DIR:-$(xcode-select -p)}
  version=$(xcodebuild -version | awk 'NR == 1 {split($2,v,"."); print v[1] "-" v[2]}')
  if ! bounded 45 xcrun simctl list -j >"$RUNNER_TEMP/sim-list.json"; then
    if [[ ${LAB:-} != sim-headless && ${LAB:-} != sim-duo-headless ]]; then exit 1; fi
    # On this fresh hosted machine only, recover a stalled user-owned service once.
    echo 'Initial inventory failed; restarting the runner user CoreSimulatorService'
    pkill -TERM -u "$(id -u)" -x CoreSimulatorService || true
    sleep 3
    bounded 60 xcrun simctl list -j >"$RUNNER_TEMP/sim-list.json"
  fi
  selection=$(python3 - "$RUNNER_TEMP/sim-list.json" "$version" "$family" <<'PY'
import json,sys
data=json.load(open(sys.argv[1]))
version,family=sys.argv[2:]
runtime="com.apple.CoreSimulator.SimRuntime.iOS-"+version
if family=="duo" and version!="27-1": runtime+="-iPhone19-4"
available=[r["identifier"] for r in data["runtimes"] if r.get("isAvailable")]
print("Available runtimes: "+", ".join(available),file=sys.stderr)
if family=="duo":
    if runtime not in available: sys.exit("Matching runtime unavailable: "+runtime)
    device_type="com.apple.CoreSimulator.SimDeviceType.iPhone-Duo"
else:
    def ordinary(group):
        return [d for d in group if d.get("isAvailable") and d["name"].startswith("iPhone") and "Duo" not in d["name"]]
    # The Xcode 27.1 runtime on this image supports Duo but rejected an
    # ordinary iPhone 17 Pro (SimError 403). Select a known compatible
    # type/runtime pair from the installed ordinary-phone inventory.
    pairs=[(key,ordinary(group)) for key,group in data["devices"].items() if key in available and "iOS" in key]
    pairs=[(key,phones) for key,phones in pairs if phones]
    print("Ordinary-phone runtimes: "+", ".join(key for key,_ in pairs),file=sys.stderr)
    if not pairs: sys.exit("No available ordinary-phone device/runtime pair")
    preferred="com.apple.CoreSimulator.SimRuntime.iOS-"+version.split("-")[0]+"-0"
    runtime,phones=next(((key,phones) for key,phones in pairs if key==runtime),
                        next(((key,phones) for key,phones in pairs if key==preferred),pairs[0]))
    phone=next((d for d in phones if "17 Pro" in d["name"] and "Max" not in d["name"]),phones[0])
    device_type=phone.get("deviceTypeIdentifier")
if not device_type or not any(d["identifier"]==device_type for d in data["devicetypes"]): sys.exit("Device type unavailable")
print(runtime,device_type)
PY
)
  read -r runtime device_type <<<"$selection"
  echo "Case $QA_SIM_CASE; runtime $runtime; device type $device_type"
  cargo test --locked --manifest-path src-tauri/Cargo.toml --lib --no-run
  if [[ $family == duo ]]; then
    cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator:: -- --test-threads=1
    # Select the exact executable Cargo produced. Avoid another Cargo graph
    # traversal on a hot host between the readiness gates and the live test.
    cargo test --locked --manifest-path src-tauri/Cargo.toml --lib --no-run --message-format=json > "$RUNNER_TEMP/cargo-artifacts.jsonl"
    test_exe=$(python3 - "$RUNNER_TEMP/cargo-artifacts.jsonl" <<'PY'
import json,pathlib,sys
events=[json.loads(l) for l in open(sys.argv[1])]
matches={e["executable"] for e in events if e.get("reason")=="compiler-artifact" and e.get("executable") and e["profile"].get("test") and e["target"]["src_path"].endswith("/src/lib.rs")}
if len(matches)!=1: sys.exit("Expected one native library test binary")
p=pathlib.Path(matches.pop()).resolve(strict=True)
if not p.is_relative_to(pathlib.Path("src-tauri/target").resolve()): sys.exit("Unexpected compilation path")
print(p)
PY
)
    test_id="simulator::duo::tests::$QA_SIM_CASE"
    "$test_exe" --ignored --list --exact "$test_id" | grep -Fx "$test_id: test"
    sysctl hw.memsize vm.swapusage
    df -h "$RUNNER_TEMP"
    uptime
    # Compile the real helper before boot to distinguish a toolchain failure from
    # the simulator's CPU load. Rust still builds and signs its own helper.
    helper_status=0
    started=$SECONDS
    bounded 120 xcrun --sdk iphonesimulator clang -fobjc-arc -O2 -arch arm64 \
      -mios-simulator-version-min=17.0 -framework Foundation -framework IOKit \
      src-tauri/src/simulator/duo_helper.m -o "$RUNNER_TEMP/qa-duo-helper" || helper_status=$?
    printf 'SIMULATOR_PROBE clang-before-boot exit=%s duration=%ss\n' "$helper_status" "$((SECONDS - started))"
    if (( helper_status == 0 )); then
      bounded 40 codesign -f -s - "$RUNNER_TEMP/qa-duo-helper" || failed=1
    else
      failed=1
    fi
  fi
  id=$(bounded 60 xcrun simctl create "VENKY QA $family" "$device_type" "$runtime")
  cleanup() {
    # Fresh host, synthetic simulator data, bounded service log output.
    bounded 45 log show --last 5m --style compact --predicate 'process == "CoreSimulatorService" OR process == "Simulator" OR process == "DeviceHub" OR process == "CoreDeviceService" OR subsystem BEGINSWITH "com.apple.CoreSimulator"' >"$RUNNER_TEMP/sim-services.log" 2>&1 || true
    grep -Eic "error|fail|timed out" "$RUNNER_TEMP/sim-services.log" || true
    bounded 45 xcrun simctl shutdown "$id" || true
    bounded 45 xcrun simctl delete "$id" || true
  }
  trap cleanup EXIT
  # Boot before displaying the device, so GUI launch does not race CoreSimulator boot.
  if ! bounded 420 xcrun simctl bootstatus "$id" -b; then
    echo '::error::Device boot failed before readiness checks'
    exit 1
  fi
  # Xcode 27 can provide Device Hub in place of the standalone Simulator app.
  # Launch the UI that is actually installed and preserve the real simctl test
  # even when GUI activation is unavailable.
  hub="${developer%/Contents/Developer}/Contents/Applications/DeviceHub.app"
  simulator="$developer/Applications/Simulator.app"
  if [[ ${LAB:-} == sim-headless || ${LAB:-} == sim-duo-headless ]]; then
    echo "Headless simulator control: no Device Hub or Simulator UI opened"
  elif [[ -d $hub ]]; then
    open "$hub" || failed=1
    for attempt in {1..10}; do
      if pgrep -x DeviceHub >/dev/null; then break; fi
      sleep 1
    done
    pgrep -x DeviceHub >/dev/null || failed=1
    echo 'Using installed Xcode Device Hub'
  elif [[ -d $simulator ]]; then
    open -a "$simulator" --args -CurrentDeviceUDID "$id" || failed=1
    echo 'Using installed Simulator application'
  else
    echo '::warning::No bundled simulator GUI application; proceeding with simctl'
    failed=1
  fi
  probe() {
    local label=$1
    shift
    local started=$SECONDS status=0
    bounded 40 "$@" > "$RUNNER_TEMP/$label.log" 2>&1 || status=$?
    printf 'SIMULATOR_PROBE %s exit=%s duration=%ss\n' "$label" "$status" "$((SECONDS - started))"
    if (( status != 0 )); then
      tail -n 12 "$RUNNER_TEMP/$label.log"
      failed=1
    fi
  }
  # First boot may complete long before the device services are responsive.
  # Warm-up is outside all application measurements and never replaces a probe.
  echo 'Letting post-boot services settle before the independent readiness checks'
  sleep 90
  selected_booted() {
    python3 - "$id" "$1" <<'PY'
import json,sys
devices=json.load(open(sys.argv[2]))['devices']
sys.exit(0 if any(d['udid']==sys.argv[1] and d['state']=='Booted' for ds in devices.values() for d in ds) else 1)
PY
  }
  ready=false
  for attempt in 1 2 3; do
    start=$SECONDS
    state=0
    bounded 60 xcrun simctl list devices booted -j >"$RUNNER_TEMP/settle.json" || state=$?
    elapsed=$((SECONDS-start))
    echo "SIMULATOR_SETTLE attempt=$attempt exit=$state duration=${elapsed}s"
    if ((state == 0 && elapsed < 20)) && selected_booted "$RUNNER_TEMP/settle.json"; then
      ready=true
      break
    fi
    if ((attempt < 3)); then sleep 35; fi
  done
  if [[ $ready != true ]]; then echo '::warning::Inventory slow at end of warm-up, running strict probes'; fi
  # Start CoreDevice discovery in advance on this new host, without
  # replacing the required display, helper or screenshot checks.
  pre=0
  bounded 90 xcrun devicectl device info displays --device "$id" --json-output "$RUNNER_TEMP/discover.json" >/dev/null 2>&1 || pre=$?
  echo "CoreDevice first enumeration exit=$pre"
  sleep 80
  sysctl vm.swapusage
  uptime
  # Pay the first AXe framework load before the mandatory checks.
  # On a fresh three-core host the SpringBoard boot workload can linger.
  sleep 35
  warm=0
  bounded 40 axe describe-ui --udid "$id" > "$RUNNER_TEMP/axe-warmup.log" 2>&1 || warm=$?
  echo "AXe first load exit=$warm"
  sleep 12
  if [[ $family == duo ]]; then
    # Give first-boot background services time to finish on a 3-core VM.
    # Stop settling after 15 minutes and leave every test deadline intact.
    finish=$((SECONDS+900))
    while (( SECONDS < finish )); do
      if python3 - <<'PY'
import os, sys
n=os.getloadavg()[0]
print("Post-boot 1-minute load",round(n,1))
sys.exit(0 if n<10 else 1)
PY
      then break; fi
      sleep 45
    done
  fi
  probe inventory xcrun simctl list devices booted -j
  selected_booted "$RUNNER_TEMP/inventory.log" || failed=1
  probe springboard xcrun simctl spawn "$id" launchctl print system/com.apple.SpringBoard
  if [[ $family == duo ]]; then
    # Duo exposes two display targets. A bare screenshot is rejected as ambiguous.
    probe screenshot-cover xcrun simctl io "$id" screenshot --display=primary "$RUNNER_TEMP/readiness-cover.png"
    [[ -s "$RUNNER_TEMP/readiness-cover.png" ]] || failed=1
    probe displays xcrun devicectl device info displays --device "$id" --json-output -
    if [[ -x "$RUNNER_TEMP/qa-duo-helper" ]]; then
      probe native-touchscreens xcrun simctl spawn "$id" "$RUNNER_TEMP/qa-duo-helper" touchscreens
      if ! grep -Eq "[[:xdigit:]]{8}-[[:xdigit:]]{4}-[[:xdigit:]]{4}-[[:xdigit:]]{4}-[[:xdigit:]]{12}" "$RUNNER_TEMP/native-touchscreens.log"; then
        echo "::error::Native touchscreen inventory is empty"
        failed=1
      fi
      probe native-home xcrun simctl spawn "$id" "$RUNNER_TEMP/qa-duo-helper" home
    fi
  else
    probe screenshot xcrun simctl io "$id" screenshot "$RUNNER_TEMP/readiness.png"
    [[ -s "$RUNNER_TEMP/readiness.png" ]] || failed=1
    probe settings-launch xcrun simctl launch "$id" com.apple.Preferences
    sleep 7
    probe settings-accessibility axe describe-ui --udid "$id"
    probe home-button axe button home --udid "$id"
  fi
  sleep 3
  probe accessibility axe describe-ui --udid "$id"
  echo "Simulator-related process state (host):"
  ps -ax -o state,%cpu,%mem,comm | grep -E 'CoreSimulator|DeviceHub|SimulatorTrampoline|SpringBoard|CoreDevice' | tail -n 25 || true
  if (( failed != 0 )); then
    echo "::error::Simulator readiness failed; original application assertion not executed"
    exit 1
  fi
  # The Rust resolver queries available devices. Verify that exact path,
  # including the selected UDID, after AXe and CoreDevice have launched.
  if [[ $family == duo ]]; then
    # Sample while the post-boot load drains. These measurements are never
    # substitutes for the two 20 second probes or the timed native assertions.
    for pre in 1 2 3; do
      sysctl vm.swapusage || true
      uptime
      began=$SECONDS
      rc=0
      bounded 70 xcrun simctl list devices available -j > "$RUNNER_TEMP/duo-inventory.json" || rc=$?
      duration=$((SECONDS-began))
      echo "Inventory warm-up $pre status=$rc duration=${duration}s"
      if (( rc == 0 && duration < 6 )) && selected_booted "$RUNNER_TEMP/duo-inventory.json"; then break; fi
      sleep 45
    done
    for sample in 1 2; do
      label="resolver-$sample"
      started=$SECONDS
      if ! bounded 20 xcrun simctl list devices available -j >"$RUNNER_TEMP/$label.json" || ! selected_booted "$RUNNER_TEMP/$label.json"; then
        echo "::error::Device resolver readiness failed before original Rust case"
        exit 1
      fi
      echo "SIMULATOR_PROBE $label exit=0 duration=$((SECONDS-started))s"
      if (( sample == 1 )); then sleep 15; fi
    done
  fi
  export VENKY_QA_SIMULATOR="$id"
  # Stream only the exact synthetic simulator case and enforce a process-group deadline.
  uptime
  echo "Starting native Rust case $QA_SIM_CASE"
  if [[ $family == duo ]]; then
    (cd src-tauri && bounded 480 "$test_exe" --ignored --exact "$test_id" --test-threads=1 --nocapture) 2>&1 | tee "$RUNNER_TEMP/sim-case.log" || failed=1
  else
    bounded 480 cargo test --locked --manifest-path src-tauri/Cargo.toml --lib "$QA_SIM_CASE" -- --ignored --test-threads=1 --nocapture 2>&1 | tee "$RUNNER_TEMP/sim-case.log" || failed=1
  fi
  grep -Eq '^test result: ok\. 1 passed' "$RUNNER_TEMP/sim-case.log" || failed=1
  exit "$failed"
elif [[ $RUNNER_OS == macOS ]]; then
  if [[ ${LAB:-} == sim-rust ]]; then
    export DEVELOPER_DIR=/Applications/Xcode_26.2.app/Contents/Developer
    [[ -d $DEVELOPER_DIR ]] || { echo '::error::Xcode 26.2 is unavailable'; exit 1; }
  fi
  swift -e 'import CoreGraphics; print("Screen capture permission:", CGPreflightScreenCaptureAccess())'
  if [[ ${LAB:-} != xcode-rust ]]; then bash scripts/qa/mac-window.sh || failed=1; fi
  xcodebuild -version
  if [[ ${LAB:-} == xcode-rust ]]; then
    sw_vers
    xcrun simctl list runtimes
  fi
  check signs_a_scratch_bundle
  if [[ $(uname -m) != arm64 ]]; then exit "$failed"; fi
  HOMEBREW_NO_AUTO_UPDATE=1 brew install cameroncooke/axe/axe
  axe --version
  simctl_setup() {
    python3 - "$@" <<'PY'
import subprocess, sys
seconds, *args = sys.argv[1:]
print("Xcode setup: simctl " + " ".join(args), file=sys.stderr, flush=True)
try:
    result = subprocess.run(["xcrun", "simctl", *args], timeout=int(seconds))
except subprocess.TimeoutExpired:
    sys.exit("Xcode setup timed out after " + seconds + "s: simctl " + " ".join(args))
sys.exit(result.returncode)
PY
  }
  start_device_hub() {
    # Use the Device Hub embedded in the selected Xcode for Duo display operations.
    developer=${DEVELOPER_DIR:-$(xcode-select -p)}
    hub="${developer%/Contents/Developer}/Contents/Applications/DeviceHub.app"
    [[ -d $hub ]] || { echo '::error::Xcode Device Hub is unavailable'; return 1; }
    open -g "$hub" || return 1
    for attempt in {1..10}; do
      if pgrep -x DeviceHub >/dev/null; then break; fi
      sleep 1
    done
    pgrep -x DeviceHub >/dev/null || { echo '::error::Xcode Device Hub did not start'; return 1; }
    echo 'Xcode Device Hub started'
  }
  simulator_probe() {
    python3 - "$@" <<'PY'
import subprocess, sys, time
label, *args = sys.argv[1:]
start = time.monotonic()
try:
    result = subprocess.run(args, capture_output=True, timeout=25)
except subprocess.TimeoutExpired:
    print(f"{label}: timed out after 25s")
else:
    error = result.stderr.decode(errors="replace").strip().replace("\n", " ")[:400]
    print(f"{label}: exit {result.returncode}, {len(result.stdout)} bytes, {time.monotonic() - start:.1f}s {error}")
PY
  }
  id=$(simctl_setup 45 list -j devices available | python3 -c '
import json, os, sys
devices=json.load(sys.stdin)["devices"]
if os.environ.get("LAB") == "sim-rust":
    devices={"iOS-26-2": devices.get("com.apple.CoreSimulator.SimRuntime.iOS-26-2", [])}
phones=[d for k, group in devices.items() if "iOS" in k
    for d in group if d["name"].startswith("iPhone") and "Duo" not in d["name"]]
if not phones:
    sys.exit("No supported phone simulator on this runner")
print(phones[-1]["name"], file=sys.stderr)
print(phones[-1]["udid"])')
  simctl_setup 240 bootstatus "$id" -b
  if [[ ${LAB:-} != xcode-rust ]]; then
    open -a "${DEVELOPER_DIR:-$(xcode-select -p)}/Applications/Simulator.app" --args -CurrentDeviceUDID "$id"
  else
    simulator_probe "Phone: SpringBoard" xcrun simctl spawn "$id" launchctl print system/com.apple.SpringBoard
    simulator_probe "Phone: accessibility" axe describe-ui --udid "$id"
  fi
  sleep 8
  cargo test --locked --manifest-path src-tauri/Cargo.toml --lib screen_dimensions_from_new_xcode_capabilities
  # The Rust resolver queries available devices. Verify that exact path,
  # including the selected UDID, after AXe and CoreDevice have launched.
  if [[ $family == duo ]]; then
    # Sample while the post-boot load drains. These measurements are never
    # substitutes for the two 20 second probes or the timed native assertions.
    for pre in 1 2 3; do
      sysctl vm.swapusage || true
      uptime
      began=$SECONDS
      rc=0
      bounded 70 xcrun simctl list devices available -j > "$RUNNER_TEMP/duo-inventory.json" || rc=$?
      duration=$((SECONDS-began))
      echo "Inventory warm-up $pre status=$rc duration=${duration}s"
      if (( rc == 0 && duration < 6 )) && selected_booted "$RUNNER_TEMP/duo-inventory.json"; then break; fi
      sleep 45
    done
    for sample in 1 2; do
      label="resolver-$sample"
      started=$SECONDS
      if ! bounded 20 xcrun simctl list devices available -j >"$RUNNER_TEMP/$label.json" || ! selected_booted "$RUNNER_TEMP/$label.json"; then
        echo "::error::Device resolver readiness failed before original Rust case"
        exit 1
      fi
      echo "SIMULATOR_PROBE $label exit=0 duration=$((SECONDS-started))s"
      if (( sample == 1 )); then sleep 15; fi
    done
  fi
  export VENKY_QA_SIMULATOR="$id"
  check live_booted_simulator_answers_every_call
  check live_agent_loop_sees_points_and_acts
  if [[ ${LAB:-} == xcode-rust ]]; then
    simctl_setup 45 shutdown "$id"
    start_device_hub || failed=1
    xcode_minor=$(xcodebuild -version | awk 'NR == 1 {split($2, version, "."); print version[1] "-" version[2]}')
    rt=$(simctl_setup 45 list runtimes -j | python3 -c '
import json, sys
version=sys.argv[1]
runtime="com.apple.CoreSimulator.SimRuntime.iOS-"+version
if version != "27-1":
    runtime+="-iPhone19-4"
print(next((r["identifier"] for r in json.load(sys.stdin)["runtimes"]
    if r.get("isAvailable") and r["identifier"] == runtime), ""))' "$xcode_minor")
    if [[ -n $rt ]] && simctl_setup 45 list devicetypes | grep -F "SimDeviceType.iPhone-Duo"; then
      duo=$(simctl_setup 45 create "iPhone Duo" com.apple.CoreSimulator.SimDeviceType.iPhone-Duo "$rt")
      trap 'simctl_setup 45 shutdown "$duo" || true; simctl_setup 45 delete "$duo" || true' EXIT
      simctl_setup 240 bootstatus "$duo" -b
      simulator_probe "Duo: device inventory" xcrun simctl list devices available -j
      simulator_probe "Duo: SpringBoard" xcrun simctl spawn "$duo" launchctl print system/com.apple.SpringBoard
      simulator_probe "Duo: CoreDevice displays" xcrun devicectl device info displays --device "$duo" --json-output -
      export VENKY_QA_SIMULATOR="$duo"
      check live_duo_folds_shows_both_displays_and_taps_the_inner_one
      check live_duo_taps_by_label_and_point_on_the_inner_display
    else
      echo "::error::Duo device type or compatible runtime unavailable"
      failed=1
    fi
  fi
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

  # Exact CLI versions on a fresh machine. Only catalog/status operations.
  export VENKYCODE_SMOKE_COMMANDS=1 VENKYCODE_SMOKE_CWD="$RUNNER_TEMP/fixture-project"
  export DISABLE_TELEMETRY=1 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 OPENCODE_DISABLE_AUTOUPDATE=1
  mkdir "$VENKYCODE_SMOKE_CWD"
  npm install --prefix "$RUNNER_TEMP/providers" --no-fund --no-audit --ignore-scripts \
    @openai/codex@0.179.0 @anthropic-ai/claude-code@2.1.353 opencode-ai@1.19.6 @earendil-works/pi-coding-agent@1.10.0
  export PATH="$RUNNER_TEMP/providers/node_modules/.bin:$PATH"
  (cd "$RUNNER_TEMP/providers/node_modules/@anthropic-ai/claude-code" && node install.cjs)
  (cd "$RUNNER_TEMP/providers/node_modules/opencode-ai" && node postinstall.mjs)
  for cli in codex claude opencode pi; do "$cli" --version || failed=1; done
  check installed_codex_catalog
  check installed_claude_status_reads_saved_login_with_environment_overrides_removed
  check installed_claude_catalog
  check installed_command_catalog_smoke
  check live_installed_usage
  export PI_CODING_AGENT_DIR="$RUNNER_TEMP/pi-profile"
  mkdir "$PI_CODING_AGENT_DIR"
  echo '{"providers":{"fixture":{"baseUrl":"http://127.0.0.1:1/v1","api":"openai-completions","apiKey":"fixture","models":[{"id":"offline","name":"Fixture"}]}}}' > "$PI_CODING_AGENT_DIR/models.json"
  check installed_pi_lists_models_without_prompting
  # Prime discovery before the two simultaneous reads to avoid comparing two upstream snapshots.
  # Choose a model still advertised after the CLI refreshes its local registry.
  opencode models > /dev/null
  export VENKYCODE_OPENCODE_SMOKE_MODEL=$(opencode models | awk '/^opencode\/[0-9A-Za-z._-]+$/ { if (!choice) choice=$0; if (/-free$/ && !free) free=$0 } END {print free ? free : choice}')
  check installed_opencode_catalog_smoke
  if [[ -n $VENKYCODE_OPENCODE_SMOKE_MODEL ]]; then
    check installed_opencode_negotiates_selected_model_without_prompt
  else
    echo '::warning::No public model metadata for OpenCode ACP negotiation'
  fi
  check live_installed_agent_update_checks
  # Additional metadata-only tools are isolated from the core checks above.
  extra="$RUNNER_TEMP/other-clis"
  mkdir "$extra"
  export PATH="$extra/node_modules/.bin:$PATH"
  npm install --prefix "$extra" --ignore-scripts --no-fund --no-audit @moonshot-ai/kimi-code@2.10.1 @kilocode/cli@7.10.0 @deepseek-ai/dsh@0.3.0-rc.4 @oven/bun-linux-x64@1.5.0 @oh-my-pi/pi-coding-agent@19.8.6
  ln -s "$extra/node_modules/@oven/bun-linux-x64/bin/bun" "$RUNNER_TEMP/bin/bun"
  if [[ -f "$extra/node_modules/@kilocode/cli/postinstall.mjs" ]]; then
    (cd "$extra/node_modules/@kilocode/cli" && node postinstall.mjs)
  fi
  export KILO_DISABLE_AUTOUPDATE=true
  check live_kilo_lists_models
  # DeepSeek's adapter reads the desktop keyring before asking for metadata.
  # Provide a blank, temporary Secret Service. Never copy a user's credentials.
  sudo apt-get install -y --no-install-recommends gnome-keyring libsecret-tools
  export -f check
  dbus-run-session -- bash -euo pipefail -c '
    export XDG_RUNTIME_DIR=$(mktemp -d)
    head -c 32 /dev/urandom | base64 | gnome-keyring-daemon --unlock --components=secrets >/dev/null
    gnome-keyring-daemon --start --components=secrets >/dev/null
    failed=0
    check live_dsh_lists_models
    exit "$failed"
  ' || failed=1
  check installed_kimi_catalog
  check installed_omp_lists_models_without_prompting
else
  exit 2
fi
exit "$failed"
