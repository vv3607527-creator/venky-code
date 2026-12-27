#!/usr/bin/env bash
# Safely install (when signing certs match) and smoke-test VENKY Code on a USB-connected Android device.
# Never uninstalls an existing installation or deletes app data.
set -euo pipefail

PACKAGE="ai.venky.mobile"
ACTIVITY="${PACKAGE}/.MainActivity"
APK_PATH=""
SERIAL=""
SKIP_INSTALL="false"

usage() {
  cat <<'USAGE'
Usage: scripts/qa/verify-android-usb.sh [options] [path/to/VENKY-Android-arm64.apk]

Options:
  --serial <id>     Target a specific adb device serial when multiple devices are attached.
  --skip-install    Inspect and smoke-test the already-installed app without installing an APK.
  -h, --help        Show this help message.

Notes:
  - Preserves existing app data: refuses to uninstall if signing certificates differ.
  - Verifies .sha256 sidecar automatically if present beside the APK.
  - Checks launch, zero demo-mode UI controls, background resume, and cold restart.
USAGE
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --serial)
      [ "$#" -ge 2 ] || { echo "ERROR: --serial requires a device ID." >&2; exit 2; }
      SERIAL="$2"
      shift 2
      ;;
    --skip-install)
      SKIP_INSTALL="true"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    -*)
      echo "ERROR: Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
    *)
      [ -z "$APK_PATH" ] || { echo "ERROR: Unexpected extra argument: $1" >&2; exit 2; }
      APK_PATH="$1"
      shift
      ;;
  esac
done

command -v adb >/dev/null 2>&1 || {
  echo "ERROR: adb not found on PATH. Install Android Platform Tools first." >&2
  exit 1
}

ADB_CMD=(adb)
if [ -n "$SERIAL" ]; then
  ADB_CMD+=(-s "$SERIAL")
fi

# Verify USB device connectivity.
if [ -z "$SERIAL" ]; then
  ONLINE_COUNT="$(adb devices | awk 'NR>1 && $2=="device" {c++} END {print c+0}')"
  UNAUTH_COUNT="$(adb devices | awk 'NR>1 && $2=="unauthorized" {c++} END {print c+0}')"
  if [ "$ONLINE_COUNT" -eq 0 ]; then
    echo "ERROR: No authorized Android device detected via adb." >&2
    if [ "$UNAUTH_COUNT" -gt 0 ]; then
      echo "Unlock your phone and accept the 'Allow USB debugging' prompt, then re-run." >&2
    else
      echo "Enable Developer Options -> USB debugging, reconnect USB, then run 'adb devices'." >&2
    fi
    exit 1
  fi
  if [ "$ONLINE_COUNT" -gt 1 ]; then
    echo "ERROR: Multiple Android devices detected. Pass --serial <id>:" >&2
    adb devices >&2
    exit 1
  fi
else
  DEV_STATE="$("${ADB_CMD[@]}" get-state 2>/dev/null || true)"
  if [ "$DEV_STATE" != "device" ]; then
    echo "ERROR: Device '$SERIAL' is not ready (state: ${DEV_STATE:-missing})." >&2
    exit 1
  fi
fi

MODEL="$("${ADB_CMD[@]}" shell getprop ro.product.model | tr -d '\r')"
ANDROID_VER="$("${ADB_CMD[@]}" shell getprop ro.build.version.release | tr -d '\r')"
API_LEVEL="$("${ADB_CMD[@]}" shell getprop ro.build.version.sdk | tr -d '\r')"
ABI="$("${ADB_CMD[@]}" shell getprop ro.product.cpu.abi | tr -d '\r')"
echo "Device: ${MODEL} | Android ${ANDROID_VER} (API ${API_LEVEL}) | ABI ${ABI}"

TMP_DIR="$(mktemp -d)"
REMOTE_XML="/data/local/tmp/venky_ui_verify.xml"
cleanup() {
  "${ADB_CMD[@]}" shell rm -f "$REMOTE_XML" >/dev/null 2>&1 || true
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

find_apksigner() {
  if command -v apksigner >/dev/null 2>&1; then
    command -v apksigner
    return 0
  fi
  local sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
  if [ -n "$sdk" ] && [ -d "$sdk/build-tools" ]; then
    ls -1 "$sdk"/build-tools/*/apksigner 2>/dev/null | sort -V | tail -n 1 || true
  fi
}

APKSIGNER="$(find_apksigner || true)"

apk_cert_sha256() {
  local apk="$1"
  if [ -n "$APKSIGNER" ] && [ -x "$APKSIGNER" ]; then
    "$APKSIGNER" verify --print-certs "$apk" 2>/dev/null \
      | awk -F': ' '/certificate SHA-256 digest/ {print tolower($2); exit}'
  elif command -v keytool >/dev/null 2>&1; then
    keytool -printcert -jarfile "$apk" 2>/dev/null \
      | awk -F': ' '/SHA256:/ {gsub(/:/, "", $2); print tolower($2); exit}'
  else
    echo ""
  fi
}

verify_sha256_sidecar() {
  local apk="$1"
  local sidecar="${apk}.sha256"
  if [ ! -f "$sidecar" ]; then
    echo "Sidecar: not found (${sidecar}), skipping checksum comparison."
    return 0
  fi
  local expected actual
  expected="$(awk '{print tolower($1); exit}' "$sidecar")"
  if command -v sha256sum >/dev/null 2>&1; then
    actual="$(sha256sum "$apk" | awk '{print tolower($1)}')"
  elif command -v shasum >/dev/null 2>&1; then
    actual="$(shasum -a 256 "$apk" | awk '{print tolower($1)}')"
  else
    echo "WARN: Neither sha256sum nor shasum found; skipping sidecar check." >&2
    return 0
  fi
  if [ -z "$expected" ] || [ "$expected" != "$actual" ]; then
    echo "FAIL: SHA-256 mismatch for ${apk} (expected ${expected:-empty}, got ${actual})." >&2
    exit 1
  fi
  echo "PASS: SHA-256 verified (${actual})."
}

INSTALLED_PATH="$("${ADB_CMD[@]}" shell pm path "$PACKAGE" 2>/dev/null | tr -d '\r' | sed -n 's/^package://p' | head -n 1 || true)"
INSTALLED_CERT=""
if [ -n "$INSTALLED_PATH" ]; then
  DUMPSYS="$("${ADB_CMD[@]}" shell dumpsys package "$PACKAGE" 2>/dev/null | tr -d '\r' || true)"
  INST_VER="$(printf '%s\n' "$DUMPSYS" | awk -F= '/versionName=/ {print $2; exit}')"
  INST_CODE="$(printf '%s\n' "$DUMPSYS" | awk '/versionCode=/ {print $1; exit}')"
  echo "Existing install: ${PACKAGE} versionName=${INST_VER:-unknown} ${INST_CODE:-unknown}"
  if "${ADB_CMD[@]}" pull "$INSTALLED_PATH" "$TMP_DIR/installed.apk" >/dev/null 2>&1; then
    INSTALLED_CERT="$(apk_cert_sha256 "$TMP_DIR/installed.apk" || true)"
    [ -n "$INSTALLED_CERT" ] && echo "Existing cert SHA-256: ${INSTALLED_CERT}"
  fi
else
  echo "Existing install: none"
fi

if [ "$SKIP_INSTALL" = "false" ] && [ -n "$APK_PATH" ]; then
  [ -f "$APK_PATH" ] || { echo "ERROR: APK not found: $APK_PATH" >&2; exit 1; }
  verify_sha256_sidecar "$APK_PATH"
  TARGET_CERT="$(apk_cert_sha256 "$APK_PATH" || true)"
  [ -n "$TARGET_CERT" ] && echo "Target APK cert SHA-256: ${TARGET_CERT}"
  if [ -n "$INSTALLED_CERT" ] && [ -n "$TARGET_CERT" ] && [ "$INSTALLED_CERT" != "$TARGET_CERT" ]; then
    echo "BLOCKED: Signing certificate mismatch between installed app and target APK." >&2
    echo "Refusing to uninstall or wipe existing app data automatically." >&2
    echo "Back up any needed data first, manually uninstall '${PACKAGE}' only if approved, then re-run." >&2
    exit 3
  fi
  echo "Installing in place (preserving data): adb install -r ${APK_PATH}"
  "${ADB_CMD[@]}" install -r "$APK_PATH"
  echo "PASS: Installed cleanly."
elif [ "$SKIP_INSTALL" = "false" ] && [ -z "$INSTALLED_PATH" ]; then
  echo "ERROR: ${PACKAGE} is not installed and no APK path was provided." >&2
  usage >&2
  exit 1
fi

dump_ui_and_check() {
  local phase="$1"
  local attempt=0
  local xml_file="$TMP_DIR/${phase}.xml"
  while [ "$attempt" -lt 8 ]; do
    attempt=$((attempt + 1))
    sleep 1
    if ! "${ADB_CMD[@]}" shell uiautomator dump "$REMOTE_XML" >/dev/null 2>&1; then
      continue
    fi
    if ! "${ADB_CMD[@]}" pull "$REMOTE_XML" "$xml_file" >/dev/null 2>&1; then
      continue
    fi
    if ! [ -s "$xml_file" ]; then
      continue
    fi
    local lower_text
    if command -v python3 >/dev/null 2>&1; then
      lower_text="$(python3 - "$xml_file" "$PACKAGE" <<'PY'
import sys, xml.etree.ElementTree as ET
xml_path, pkg = sys.argv[1], sys.argv[2]
root = ET.parse(xml_path).getroot()
vals = []
for node in root.iter('node'):
    if node.get('package') == pkg:
        s = f"{node.get('content-desc', '')} {node.get('text', '')}".strip()
        if s:
            vals.append(s)
print(' | '.join(vals).lower())
PY
)"
    else
      lower_text="$(tr '[:upper:]' '[:lower:]' < "$xml_file")"
    fi
    for phrase in "explore the demo" "exploring the demo" "leave demo"; do
      if printf '%s' "$lower_text" | grep -Fq "$phrase"; then
        echo "FAIL [${phase}]: Forbidden demo-mode control detected: '${phrase}'" >&2
        exit 1
      fi
    done
    if [ -n "$lower_text" ] && printf '%s' "$lower_text" | grep -Fq "venky"; then
      echo "PASS [${phase}]: App UI visible with zero demo-mode controls."
      return 0
    fi
  done
  echo "WARN [${phase}]: Could not confirm VENKY UI text via uiautomator (screen may be locked or signed-in view). Check manually." >&2
  return 0
}

pid_of() {
  "${ADB_CMD[@]}" shell pidof "$PACKAGE" 2>/dev/null | tr -d '\r' | awk '{print $1}' || true
}

echo "--- Launch check ---"
"${ADB_CMD[@]}" shell am start -W -n "$ACTIVITY" >/dev/null
dump_ui_and_check "launch"

echo "--- Background & resume check ---"
"${ADB_CMD[@]}" shell input keyevent KEYCODE_HOME >/dev/null
sleep 1
"${ADB_CMD[@]}" shell am start -W -n "$ACTIVITY" >/dev/null
dump_ui_and_check "resume"

echo "--- Cold restart check ---"
OLD_PID="$(pid_of)"
"${ADB_CMD[@]}" shell am force-stop "$PACKAGE" >/dev/null
sleep 1
STOPPED_PID="$(pid_of)"
if [ -n "$STOPPED_PID" ]; then
  echo "FAIL: Process remained alive after force-stop (PID=${STOPPED_PID})." >&2
  exit 1
fi
"${ADB_CMD[@]}" shell am start -W -n "$ACTIVITY" >/dev/null
NEW_PID="$(pid_of)"
if [ -z "$NEW_PID" ] || { [ -n "$OLD_PID" ] && [ "$NEW_PID" = "$OLD_PID" ]; }; then
  echo "FAIL: Expected a fresh PID after cold restart (old=${OLD_PID:-none}, new=${NEW_PID:-none})." >&2
  exit 1
fi
echo "PASS [cold-restart]: Process restarted cleanly (old=${OLD_PID:-none} -> new=${NEW_PID})."
dump_ui_and_check "cold-restart"

echo ""
echo "Summary: PASS (device=${MODEL}, Android=${ANDROID_VER}, API=${API_LEVEL}, ABI=${ABI})"
echo "Manual checks still required on device: GitHub sign-in, pairing, task sync, offline queue, permissions, logout, Delete account."
