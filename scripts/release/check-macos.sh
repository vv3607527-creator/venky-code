#!/usr/bin/env bash
# Gatekeeper is a distribution check. Never change quarantine or launch a rejected app.
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
[[ $(uname -m) == "$EXPECTED_ARCH" ]]
case "$EXPECTED_ARCH" in arm64) arch=arm64 ;; x86_64) arch=x64 ;; *) exit 1 ;; esac
cd assets
image="VENKY-macOS-$arch.dmg"
shasum -a 256 -c "$image.sha256"
mount=$(mktemp -d "$RUNNER_TEMP/gatekeeper.XXXXXX")
hdiutil attach "$image" -readonly -nobrowse -noautoopen -mountpoint "$mount" -quiet
trap 'hdiutil detach "$mount" -quiet' EXIT
app="$mount/VENKY Code.app"
codesign --verify --strict --deep "$app"
details=$(codesign -dv --verbose=4 "$app" 2>&1)
if [[ ${QA_DISTRIBUTION_DETAILS:-false} == true ]]; then
  executable=$(/usr/libexec/PlistBuddy -c 'Print CFBundleExecutable' "$app/Contents/Info.plist")
  binary="$app/Contents/MacOS/$executable"
  echo "Bundled slice(s): $(lipo -archs "$binary")"
  lipo "$binary" -verify_arch "$EXPECTED_ARCH"
  echo "Signature identity and runtime: $(printf '%s\n' "$details" | grep -E '^(Signature=|CodeDirectory |Runtime Version=|TeamIdentifier=)' | paste -sd ' ' -)"
  plist="$RUNNER_TEMP/venky-signature-entitlements.plist"
  codesign -d --entitlements - "$app" > "$plist"
  if [[ -s $plist ]]; then
    plutil -lint "$plist"
    python3 -c 'import plistlib,sys; entitlements=plistlib.load(open(sys.argv[1],"rb")); print("Entitlement keys:", ", ".join(sorted(entitlements))); assert not entitlements.get("com.apple.security.get-task-allow"), "Debug signing entitlement in package"' "$plist"
  else
    echo 'No explicit code signing entitlements'
  fi
  if command -v syspolicy_check >/dev/null; then
    syspolicy_check distribution "$app" || echo 'Distribution assessment rejected'
    # Never run the control. Compare the read-only policy diagnostic against a minimal development binary.
    control="$RUNNER_TEMP/PolicyControl.app"
    mkdir -p "$control/Contents/MacOS"
    printf 'int main(void){return 0;}\n' | xcrun clang -x c - -o "$control/Contents/MacOS/PolicyControl"
    python3 - "$control/Contents/Info.plist" <<'PY'
import plistlib,sys
plist=dict(CFBundleExecutable="PolicyControl",CFBundleIdentifier="invalid.example.policycontrol",CFBundleName="PolicyControl",CFBundleVersion="1",CFBundleShortVersionString="1.0",CFBundlePackageType="APPL")
with open(sys.argv[1],"wb") as f: plistlib.dump(plist,f)
PY
    codesign --force -s - --options runtime "$control"
    codesign --verify --strict --deep "$control"
    echo 'Start policy control (no application code or assets)'
    syspolicy_check distribution "$control" || echo 'Control rejected'
    echo 'End policy control'
  fi
fi
developer=no
ticket=no
accepted=no
if grep -q '^Authority=Developer ID Application:' <<< "$details"; then developer=yes; fi
if xcrun stapler validate "$app"; then ticket=yes; fi
if spctl --assess --type execute -vv "$app"; then accepted=yes; fi
echo "$EXPECTED_ARCH Developer ID=$developer stapled ticket=$ticket Gatekeeper=$accepted" | tee -a "$GITHUB_STEP_SUMMARY"
if [[ $developer != yes || $ticket != yes || $accepted != yes ]]; then
  if [[ ${ALLOW_UNSIGNED_MACOS:-false} == true || ${VENKY_ALLOW_UNSIGNED:-false} == true ]]; then
    echo "::warning::macOS $EXPECTED_ARCH is PREVIEW / UNSIGNED (ad-hoc). Developer ID signing and notarization have not passed."
    echo "**PREVIEW / UNSIGNED (ad-hoc)** — macOS distribution checks did not pass (preview mode enabled)." >> "$GITHUB_STEP_SUMMARY"
  else
    echo "::warning::macOS $EXPECTED_ARCH is TEST-ONLY. Distribution checks did not pass."
    echo "**TEST ONLY** — macOS distribution is blocked." >> "$GITHUB_STEP_SUMMARY"
    [[ ${PUBLISHING:-true} == false ]] || exit 1
  fi
fi
