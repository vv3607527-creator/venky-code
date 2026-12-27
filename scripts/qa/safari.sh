#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
if [[ -n ${QA_SAFARI_DEVICE:-} ]]; then
  [[ $QA_SAFARI_DEVICE == iPhone || $QA_SAFARI_DEVICE == iPad ]]
  runtime_suffix=26-4
  devices=("$QA_SAFARI_DEVICE")
else
  # Use Xcode 26.2 and its matching iOS runtime on the macOS 26 host.
  export DEVELOPER_DIR=/Applications/Xcode_26.2.app/Contents/Developer
  [[ -d $DEVELOPER_DIR ]] || { echo '::error::Xcode 26.2 is unavailable'; exit 1; }
  runtime_suffix=26-2
  devices=(iPad)
fi
xcodebuild -version
xcrun simctl list runtimes
mkdir -p qa-images
root=website/dist
entry=/
if [[ ${PWA:-} == 1 ]]; then
  root="$RUNNER_TEMP/www"
  entry=/connect/
fi
# Add a runner-only layout probe to the built product site. No application code is modified.
cat >> "$root${entry}index.html" <<'EOF'
<script>
window.addEventListener('load', async () => {
  await document.fonts.ready;
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    const title = document.querySelector('h1');
    const device = new URLSearchParams(location.search).get('device');
    const rect = title?.getBoundingClientRect();
    const companion=location.pathname==='/connect/';
    let ready = !companion;
    let reason = 'layout';
    if (companion) {
      try {
        const link = document.querySelector('link[rel=manifest]');
        if (!isSecureContext || !link || !document.querySelector('#start:enabled')) throw Error('entry');
        const manifest = await (await fetch(link.href)).json();
        if (manifest.display !== 'standalone' || new URL(manifest.start_url, link.href).pathname !== '/connect/') {
          throw Error('manifest');
        }
        const registration = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) => setTimeout(() => reject(Error('worker-timeout')), 15000))
        ]);
        if (!registration.active || new URL(registration.scope).pathname !== '/connect/') throw Error('scope');
        ready = true;
      } catch (error) {
        reason = error.message;
      }
    }
    const ok = ready && title?.innerText.includes(companion?'VENKY Code Connect':'Great work') && rect.height>0 && rect.width>0 &&
      document.documentElement.scrollWidth<=innerWidth+1 && document.visibilityState==='visible';
    if (device==='iPhone' || device==='iPad') {
      fetch('/layout-' + device + '-' + (ok ? 'ok' : 'failed') + '?width=' + innerWidth + '&height=' + innerHeight
        + (ok ? '' : '&reason=' + encodeURIComponent(reason)));
    }
  }));
});
</script>
EOF
for type in iPhone iPad; do touch "$root/layout-$type-ok"; done
log="$RUNNER_TEMP/safari.log"
python3 -u -m http.server 4173 --bind 127.0.0.1 --directory "$root" >"$log" 2>&1 &
server=$!
id=''
bounded() {
  python3 - "$@" <<'PY'
import subprocess, sys
seconds, *args = sys.argv[1:]
try:
    sys.exit(subprocess.run(args,timeout=int(seconds)).returncode)
except subprocess.TimeoutExpired:
    print("Timed out after "+seconds+"s: "+" ".join(args), file=sys.stderr)
    sys.exit(124)
PY
}
trap 'kill "$server" || true; if [[ -n $id ]]; then bounded 45 xcrun simctl shutdown "$id" || true; fi' EXIT
curl -fsS --retry 5 --retry-connrefused -o /dev/null "http://127.0.0.1:4173${entry}"
failed=0
open_safari() {
  local device=$1 url=$2
  # URL dispatch starts Safari on a fresh simulator without a separate cold
  # launch handshake. If dispatch fails, start Safari explicitly once.
  echo 'Safari open URL from native dispatch'
  if bounded 150 xcrun simctl openurl "$device" "$url"; then return 0; fi
  echo 'Safari URL dispatch failed; try explicit launch'
  bounded 120 xcrun simctl launch "$device" com.apple.mobilesafari &&
    bounded 150 xcrun simctl openurl "$device" "$url"
}
for device in "${devices[@]}"; do
  id=$(bounded 45 xcrun simctl list -j devices available | python3 -c '
import json, sys
runtimes=json.load(sys.stdin)["devices"]
for runtime, devices in reversed(list(runtimes.items())):
    if not runtime.endswith(".SimRuntime.iOS-"+sys.argv[2]):
        continue
    match=next((d for d in devices if d["name"].startswith(sys.argv[1]) and "Duo" not in d["name"]),None)
    if match:
        print(runtime, match["name"], file=sys.stderr)
        print(match["udid"])
        break
else:
    sys.exit("No installed iOS "+sys.argv[2]+" "+sys.argv[1]+" simulator")' "$device" "$runtime_suffix")
  bounded 420 xcrun simctl bootstatus "$id" -b
  # Native openurl can start the browser by itself. A failed container query is
  # useful diagnostic evidence but does not establish whether Safari will open.
  bounded 35 xcrun simctl get_app_container "$id" com.apple.mobilesafari app >/dev/null || echo "Safari app container service did not answer for $device"
  if ! open_safari "$id" "http://127.0.0.1:4173${entry}?device=$device"; then
    echo "::error::$device Safari could not open the loopback URL"
    bounded 45 xcrun simctl io "$id" screenshot --type=jpeg "qa-images/$device.jpg" || true
    bounded 45 xcrun simctl shutdown "$id"
    id=''
    failed=1
    continue
  fi
  for n in {1..50}; do
    if grep -E "GET /layout-$device-(ok|failed)\?" "$log" >/dev/null; then break; fi
    sleep 1
  done
  if ! grep -F "GET ${entry}?device=$device " "$log" | grep ' 200 '; then
    echo "::error::$device Safari did not load the loopback entry"
    failed=1
  fi
  grep -F "GET /layout-$device-failed?" "$log" || true
  sleep 75
  bounded 45 xcrun simctl io "$id" screenshot --type=jpeg "qa-images/$device.jpg" || failed=1
  test -s "qa-images/$device.jpg" || failed=1
  sips -g pixelWidth -g pixelHeight "qa-images/$device.jpg" || failed=1
  bounded 45 xcrun simctl shutdown "$id" || failed=1
  id=''
  if ! grep -F "GET /layout-$device-ok?" "$log" | grep ' 200 '; then
    echo "::error::$device Safari did not report a ready layout"
    failed=1
  fi
done
exit "$failed"
