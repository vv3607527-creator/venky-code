#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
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
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const title = document.querySelector('h1');
    const device = new URLSearchParams(location.search).get('device');
    const rect = title?.getBoundingClientRect();
    const companion=location.pathname==='/connect/';
    const ready=companion ? document.querySelector('#start:enabled') && document.querySelector('link[rel=manifest]') && isSecureContext && 'serviceWorker' in navigator : true;
    const ok = ready && title?.innerText.includes(companion?'VENKY Code Connect':'Great work') && rect.height>0 && rect.width>0 &&
      document.documentElement.scrollWidth<=innerWidth+1 && document.visibilityState==='visible';
    if (device==='iPhone' || device==='iPad') {
      fetch('/layout-' + device + '-' + (ok ? 'ok' : 'failed') + '?width=' + innerWidth + '&height=' + innerHeight);
    }
  }));
});
</script>
EOF
for type in iPhone iPad; do touch "$root/layout-$type-ok"; done
log="$RUNNER_TEMP/safari.log"
python3 -u -m http.server 4173 --bind 127.0.0.1 --directory "$root" >"$log" 2>&1 &
server=$!
trap 'kill "$server" || true' EXIT
for device in iPhone iPad; do
  id=$(xcrun simctl list -j devices available | python3 -c '
import json, sys
runtimes=json.load(sys.stdin)["devices"]
devices=[d for k in runtimes if "iOS" in k for d in runtimes[k] if d["name"].startswith(sys.argv[1])]
if not devices: sys.exit("No installed "+sys.argv[1]+" simulator")
print(devices[-1]["udid"])' "$device")
  xcrun simctl boot "$id"
  xcrun simctl bootstatus "$id" -b
  xcrun simctl openurl "$id" "http://127.0.0.1:4173${entry}?device=$device"
  for n in {1..35}; do
    if grep -F "GET ${entry}?device=$device " "$log" | grep -q ' 200 '; then break; fi
    sleep 1
  done
  grep -F "GET ${entry}?device=$device " "$log" | grep ' 200 '
  for n in {1..25}; do
    if grep -Fq "GET /layout-$device-ok?" "$log"; then break; fi
    sleep 1
  done
  sleep 4
  if [[ ${PWA:-} == 1 ]]; then
    # An initial Safari sheet may cover the page on a fresh simulator.
    xcrun simctl openurl "$id" "http://127.0.0.1:4173${entry}"
    sleep 6
  fi
  xcrun simctl io "$id" screenshot --type=jpeg "qa-images/$device.jpg"
  xcrun simctl shutdown "$id"
  grep -F "GET /layout-$device-ok?" "$log" | grep ' 200 ' || failed=1
done
exit "${failed:-0}"
