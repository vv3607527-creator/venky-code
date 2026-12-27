#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux && $(uname -m) == "$EXPECTED_ARCH" ]]
export XDG_RUNTIME_DIR="$(mktemp -d)"
chmod 700 "$XDG_RUNTIME_DIR"
unset DISPLAY
export WAYLAND_DISPLAY=qa-display XDG_SESSION_TYPE=wayland
weston --backend=headless-backend.so --socket="$WAYLAND_DISPLAY" --idle-time=0 --no-config --use-pixman --width=1440 --height=940 >"$RUNNER_TEMP/weston.log" 2>&1 &
compositor=$!
trap 'if [[ -n "$launcher" ]]; then kill "$launcher" 2>/dev/null || true; fi; kill "$compositor" 2>/dev/null || true' EXIT
launcher=''
for i in {1..40}; do
  if ! kill -0 "$compositor"; then tail -20 "$RUNNER_TEMP/weston.log"; exit 1; fi
  if [[ -S $XDG_RUNTIME_DIR/$WAYLAND_DISPLAY ]]; then break; fi
  sleep 0.5
done
test -S "$XDG_RUNTIME_DIR/$WAYLAND_DISPLAY"
weston --version
image="assets/VENKY-Linux-$EXPECTED_ARCH.AppImage"
chmod +x "$image"
export GDK_BACKEND=wayland APPIMAGE_EXTRACT_AND_RUN=1 WEBKIT_DISABLE_DMABUF_RENDERER=1 LIBGL_ALWAYS_SOFTWARE=1
trace="$RUNNER_TEMP/client.log"
WAYLAND_DEBUG=client "$image" >"$trace" 2>&1 &
launcher=$!
for i in {1..45}; do
  if ! kill -0 "$launcher"; then grep -Ei 'failed|warning|error|display|panic' "$trace" | tail -10 | cut -c1-130 || true; exit 1; fi
  if grep -iEq 'xdg_toplevel[@#][0-9]+\.set_title\("VENKY Code' "$trace"; then break; fi
  sleep 1
done
sleep 15
kill -0 "$compositor" "$launcher"
pgrep -x venky
python3 - "$trace" <<'PY'
import re,sys
surfaces, tops, titled, attached, committed = {}, {}, set(), set(), set()
for line in open(sys.argv[1], errors='replace'):
    l = line.replace('#','@')
    if m:=re.search(r'get_xdg_surface\(new id xdg_surface@(\d+), wl_surface@(\d+)\)',l):
        surfaces[m[1]]=m[2]
    if m:=re.search(r'xdg_surface@(\d+)\.get_toplevel\(new id xdg_toplevel@(\d+)\)',l):
        tops[m[2]]=m[1]
    if m:=re.search(r'xdg_toplevel@(\d+)\.set_title\("VENKY Code',l,re.I):
        if (s:=surfaces.get(tops.get(m[1]))) is not None: titled.add(s)
    if m:=re.search(r'wl_surface@(\d+)\.attach\(wl_buffer@',l):
        attached.add(m[1])
    if (m:=re.search(r'wl_surface@(\d+)\.commit\(',l)) and m[1] in attached:
        committed.add(m[1])
print('Top levels:',len(tops),'VENKY surfaces:',len(titled),'committed:',len(committed))
if not titled.intersection(committed): sys.exit('No committed buffer on titled application surface')
print('Native Wayland: verified VENKY Code surface, buffer and commit; alive at 15s, X11 display unset')
PY
