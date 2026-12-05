#!/usr/bin/env bash
set -euo pipefail

if [[ ${GITHUB_ACTIONS:-} != true || ${RUNNER_ENVIRONMENT:-} != github-hosted || $(uname -s) != Linux ]]; then
  echo 'The candidate DEB installation requires a disposable Linux runner.' >&2
  exit 1
fi

deb=$1
expected_arch=$2
expected_version=$3
extracted_elf=$4
if dpkg-query -W -f='${Status}' venky-code 2>/dev/null; then
  echo 'A pre-existing venky-code package would invalidate this test.' >&2
  exit 1
fi
test ! -e /usr/bin/venky
installed=false
purge_on_error() {
  if [[ "$installed" == true ]]; then sudo dpkg --purge venky-code; fi
}
trap purge_on_error EXIT

installed=true
sudo dpkg --install "$deb"
test "$(dpkg-query -W -f='${Status} ${Architecture} ${Version}' venky-code)" = "install ok installed $expected_arch $expected_version"
test -z "$(dpkg --verify venky-code)"
cmp "$extracted_elf" /usr/bin/venky
node scripts/release/ci-candidate-resources.mjs '/usr/lib/VENKY Code'
grep -x 'Name=VENKY Code' '/usr/share/applications/VENKY Code.desktop'
grep -x 'Exec=venky' '/usr/share/applications/VENKY Code.desktop'

profile=$(mktemp -d "$RUNNER_TEMP/venky-deb-profile.XXXXXXXX")
mkdir -m 700 "$profile/runtime"
HOME="$profile" XDG_CONFIG_HOME="$profile/config" XDG_DATA_HOME="$profile/data" \
  XDG_CACHE_HOME="$profile/cache" XDG_RUNTIME_DIR="$profile/runtime" GDK_BACKEND=x11 \
  xvfb-run -a dbus-run-session -- bash -euc '
    /usr/bin/venky &
    pid=$!
    trap '\''kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true'\'' EXIT
    sleep 15
    kill -0 "$pid"
    window=$(timeout 15s xdotool search --onlyvisible --sync --pid "$pid" --name "^VENKY Code$" | head -n 1)
    xdotool getwindowname "$window"
  '
test -d "$profile/data/ai.venky.desktop" || test -d "$profile/config/ai.venky.desktop"

sudo dpkg --purge venky-code
installed=false
! dpkg-query -W venky-code 2>/dev/null
test ! -e /usr/bin/venky
test ! -e '/usr/share/applications/VENKY Code.desktop'
if [[ -d '/usr/lib/VENKY Code' ]]; then
  test -z "$(find '/usr/lib/VENKY Code' -type f -print -quit)"
fi
echo 'DEB install, window, fresh profile and purge passed.'
