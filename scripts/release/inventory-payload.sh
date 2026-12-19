#!/usr/bin/env bash
# Each native job receives only its own final installer and checksum.
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $(uname -m) == "$EXPECTED_ARCH" ]]
case "$RUNNER_OS-$EXPECTED_ARCH" in
  macOS-arm64) tool=darwin_arm64; sha=1217c258bd5eb91ef3189cf22a82e02f9cac07e4ce934350f428e93aff674625 ;;
  macOS-x86_64) tool=darwin_amd64; sha=e2e5831cbabaec9a36fe65c34755c1113982c842a685edce3ce0b54a0ded8003 ;;
  Linux-aarch64) tool=linux_arm64; sha=929bd163db2d7cd2255d3bcb8967208079813d7b46b0c952f7b794d8e2c7d304 ;;
  Linux-x86_64) tool=linux_amd64; sha=bb65249542db5fedeeb4d3f9b018b75e7264dbfbbb10486f044581a92f90490d ;;
  *) exit 1 ;;
esac
work=$(mktemp -d "$RUNNER_TEMP/inventory.XXXXXX")
out="$PWD/inventory"
mkdir "$out"
cd assets
curl -fsSL --retry 3 -o "$work/syft.tgz" "https://github.com/anchore/syft/releases/download/v1.55.0/syft_1.55.0_$tool.tar.gz"
echo "$sha  $work/syft.tgz" | shasum -a 256 -c -
tar -xzf "$work/syft.tgz" -C "$work" syft
if [[ $RUNNER_OS == macOS ]]; then
  image=(VENKY-macOS-*.dmg)
else
  image=(VENKY-Linux-*.AppImage)
fi
[[ ${#image[@]} == 1 && -f $image ]]
shasum -a 256 -c "$image.sha256"
shasum -a 256 "$image" > "$out/$image.sha256"
if [[ $RUNNER_OS == macOS ]]; then
  mkdir "$work/volume"
  hdiutil attach "$image" -readonly -nobrowse -noautoopen -mountpoint "$work/volume" -quiet
  trap 'hdiutil detach "$work/volume" -quiet' EXIT
  # Exclude the DMG's Applications shortcut to the host.
  payload="$work/volume/VENKY Code.app"
  test -f "$payload/Contents/MacOS/venky"
else
  chmod +x "$image"
  offset=$("./$image" --appimage-offset)
  [[ $offset =~ ^[1-9][0-9]*$ ]]
  payload="$work/appdir"
  unsquashfs -no-progress -offset "$offset" -d "$payload" "$image"
  test -f "$payload/usr/bin/venky"
fi
"$work/syft" scan "dir:$payload" -o "cyclonedx-json=$out/$image.cdx.json" -q
