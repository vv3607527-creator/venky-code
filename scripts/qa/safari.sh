#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
# The hosted image defaults to Xcode 16.4. Match the installed 26.2 simulator runtime.
export DEVELOPER_DIR=/Applications/Xcode_26.2.app/Contents/Developer
[[ -d $DEVELOPER_DIR ]] || { echo '::error::Xcode 26.2 is unavailable'; exit 1; }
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
trap 'kill "$server" || true; if [[ -n $id ]]; then xcrun simctl shutdown "$id" || true; fi' EXIT
curl -fsS --retry 5 --retry-connrefused -o /dev/null "http://127.0.0.1:4173${entry}"
failed=0
open_safari() {
  python3 - "$1" "$2" <<'PY'
import subprocess, sys
device, url = sys.argv[1:]

def simctl(label, *args):
    print(f"Safari {label}", flush=True)
    # Fresh hosted simulators can spend over a minute activating Safari after boot.
    try:
        result = subprocess.run(["xcrun", "simctl", *args], timeout=120)
        return result.returncode == 0
    except subprocess.TimeoutExpired:
        print(f"Safari {label} exceeded 120 seconds")
        return False

if not simctl("launch", "launch", device, "com.apple.mobilesafari"):
    sys.exit(1)
sys.exit(0 if simctl("open URL", "openurl", device, url) else 1)
PY
}
for device in iPhone iPad; do
  id=$(xcrun simctl list -j devices available | python3 -c '
import json, sys
runtimes=json.load(sys.stdin)["devices"]
for runtime, devices in reversed(list(runtimes.items())):
    if not runtime.endswith(".SimRuntime.iOS-26-2"):
        continue
    match=next((d for d in devices if d["name"].startswith(sys.argv[1]) and "Duo" not in d["name"]),None)
    if match:
        print(runtime, match["name"], file=sys.stderr)
        print(match["udid"])
        break
else:
    sys.exit("No installed iOS 26.2 "+sys.argv[1]+" simulator")' "$device")
  xcrun simctl bootstatus "$id" -b
  xcrun simctl get_app_container "$id" com.apple.mobilesafari app >/dev/null
  if ! open_safari "$id" "http://127.0.0.1:4173${entry}?device=$device"; then
    echo "::error::$device Safari could not open the loopback URL"
    xcrun simctl io "$id" screenshot --type=jpeg "qa-images/$device.jpg" || true
    xcrun simctl shutdown "$id"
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
  sleep 4
  xcrun simctl io "$id" screenshot --type=jpeg "qa-images/$device.jpg"
  xcrun simctl shutdown "$id"
  id=''
  if ! grep -F "GET /layout-$device-ok?" "$log" | grep ' 200 '; then
    echo "::error::$device Safari did not report a ready layout"
    failed=1
  fi
done
exit "$failed"
