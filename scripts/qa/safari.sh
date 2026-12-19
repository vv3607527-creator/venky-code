#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
mkdir -p qa-images
log="$RUNNER_TEMP/safari.log"
python3 -u -m http.server 4173 --bind 127.0.0.1 --directory website/dist >"$log" 2>&1 &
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
  xcrun simctl openurl "$id" "http://127.0.0.1:4173/?device=$device"
  for n in {1..35}; do
    if grep -F "GET /?device=$device " "$log" | grep -q ' 200 '; then break; fi
    sleep 1
  done
  grep -F "GET /?device=$device " "$log" | grep ' 200 '
  sleep 6
  xcrun simctl io "$id" screenshot --type=jpeg "qa-images/$device.jpg"
  xcrun simctl shutdown "$id"
done
