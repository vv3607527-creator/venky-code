#!/usr/bin/env bash
# Run inside a private Xvfb display on a fresh hosted runner.
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux && $(uname -m) == "$EXPECTED_ARCH" ]]
cd assets
image="VENKY-Linux-$EXPECTED_ARCH.AppImage"
sha256sum --check "$image.sha256"
sha256sum "$image"
chmod +x "$image"
export APPIMAGE_EXTRACT_AND_RUN=1 GDK_BACKEND=x11
"./$image" &
launcher=$!
trap 'kill "$launcher" 2>/dev/null || true' EXIT
for n in {1..45}; do
  kill -0 "$launcher"
  window=$(xdotool search --onlyvisible --name 'VENKY Code' 2>/dev/null | head -1 || true)
  if [[ -n $window ]]; then break; fi
  sleep 1
done
[[ -n $window ]] || { xwininfo -root -tree; exit 1; }
pid=$(xdotool getwindowpid "$window")
exe=$(readlink "/proc/$pid/exe")
[[ ${exe##*/} == venky ]]
echo "AppImage window $window belongs to PID $pid ($exe)"
xdotool getwindowgeometry "$window"
sleep 15
kill -0 "$launcher" "$pid"
xwininfo -id "$window" | grep 'Map State: IsViewable'
