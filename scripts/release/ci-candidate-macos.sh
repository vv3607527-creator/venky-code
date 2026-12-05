#!/usr/bin/env bash
set -euo pipefail

if [[ ${GITHUB_ACTIONS:-} != true || ${RUNNER_ENVIRONMENT:-} != github-hosted || $(uname -s) != Darwin ]]; then
  echo 'The candidate app launch requires a disposable macOS runner.' >&2
  exit 1
fi

built_app=$1
dmg=$2
archive=$3
expected_archs=$4
version=$(node -p "require('./package.json').version")
scratch=$(mktemp -d "$RUNNER_TEMP/venky-macos-candidate.XXXXXXXX")
mounted=false
pid=''
cleanup() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi
  if [[ "$mounted" == true ]]; then hdiutil detach "$scratch/volume" -quiet; fi
}
trap cleanup EXIT

verify_app() {
  local app=$1 archs
  codesign --verify --deep --strict "$app"
  codesign --display --verbose=4 "$app" 2>&1 | grep -x 'Signature=adhoc'
  archs=$(lipo -archs "$app/Contents/MacOS/venky" | tr ' ' '\n' | LC_ALL=C sort | paste -s -d ' ' -)
  test "$archs" = "$expected_archs"
  printf 'Mach-O slices: %s\n' "$archs"
  test "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Contents/Info.plist")" = ai.venky.desktop
  test "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$app/Contents/Info.plist")" = "$version"
  cmp "$built_app/Contents/MacOS/venky" "$app/Contents/MacOS/venky"
  node scripts/release/ci-candidate-resources.mjs "$app/Contents/Resources"
}

verify_app "$built_app"
hdiutil verify "$dmg"
mkdir "$scratch/volume" "$scratch/installed" "$scratch/unzipped" "$scratch/home" "$scratch/tmp"
hdiutil attach "$dmg" -readonly -nobrowse -noautoopen -mountpoint "$scratch/volume" -quiet
mounted=true
test "$(readlink "$scratch/volume/Applications")" = /Applications
mounted_app="$scratch/volume/VENKY Code.app"
verify_app "$mounted_app"
installed_app="$scratch/installed/VENKY Code.app"
ditto "$mounted_app" "$installed_app"
hdiutil detach "$scratch/volume" -quiet
mounted=false
verify_app "$installed_app"

ditto -c -k --sequesterRsrc --keepParent "$installed_app" "$archive"
unzip -tq "$archive"
ditto -x -k "$archive" "$scratch/unzipped"
verify_app "$scratch/unzipped/VENKY Code.app"

(
  cd "$(dirname "$archive")"
  archive_name=$(basename "$archive")
  dmg_name=$(basename "$dmg")
  shasum -a 256 "$archive_name" > "$archive_name.sha256"
  shasum -a 256 -c "$dmg_name.sha256" "$archive_name.sha256"
  cat "$dmg_name.sha256" "$archive_name.sha256"
)

HOME="$scratch/home" CFFIXED_USER_HOME="$scratch/home" TMPDIR="$scratch/tmp/" \
  "$installed_app/Contents/MacOS/venky" > "$scratch/startup.log" 2>&1 &
pid=$!
sleep 15
if ! kill -0 "$pid"; then
  cat "$scratch/startup.log"
  exit 1
fi
kill "$pid"
wait "$pid" || true
pid=''
echo 'The copied Mac app stayed alive for 15 seconds.'
