#!/usr/bin/env bash
# Interactive local helper to create the permanent PKCS12 Android upload/release
# keystore for ai.venky.mobile on the owner's own machine. Never commits or
# writes the keystore inside a git repository, and never prints passwords.
set -euo pipefail

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  cat <<'EOF'
Usage: scripts/release/init-android-keystore.sh

Interactively generates a permanent PKCS12 Android release keystore (RSA 4096)
for ai.venky.mobile outside any git repository, enforces 0600 permissions, prints
its SHA-256 certificate fingerprint, and outputs the exact `gh secret set` commands.

Refuses to run non-interactively, in CI, or inside a git repository.
EOF
  exit 0
fi

if [[ "${CI:-false}" == "true" || ! -t 0 || ! -t 1 ]]; then
  echo "Refusing to run non-interactively or in CI. Run this script directly in a local terminal." >&2
  exit 1
fi

if ! command -v keytool >/dev/null 2>&1; then
  echo "Missing 'keytool'. Install JDK 17+ and retry." >&2
  exit 1
fi

umask 077

KS_PASS=""
KEY_PASS=""
cleanup() {
  unset KS_PASS KEY_PASS || true
}
trap cleanup EXIT

DEFAULT_PATH="${HOME}/.config/venky-code/android-upload.p12"
read -r -p "Keystore output path [${DEFAULT_PATH}]: " KS_PATH
KS_PATH="${KS_PATH:-$DEFAULT_PATH}"
case "$KS_PATH" in
  "~/"*) KS_PATH="${HOME}/${KS_PATH#\~/}" ;;
  /*) ;;
  *) echo "Please provide an absolute path (or ~/...)." >&2; exit 1 ;;
esac

if [[ -e "$KS_PATH" ]]; then
  echo "Refusing to overwrite existing file: $KS_PATH" >&2
  exit 1
fi

KS_DIR="$(dirname "$KS_PATH")"
CHECK_DIR="$KS_DIR"
while [[ ! -e "$CHECK_DIR" ]]; do
  PARENT="$(dirname "$CHECK_DIR")"
  [[ "$PARENT" != "$CHECK_DIR" ]] || break
  CHECK_DIR="$PARENT"
done

if command -v git >/dev/null 2>&1 && [[ -d "$CHECK_DIR" ]] && git -C "$CHECK_DIR" rev-parse --show-toplevel >/dev/null 2>&1; then
  echo "Refusing to write keystore inside a git repository ($CHECK_DIR)." >&2
  exit 1
fi

mkdir -p "$KS_DIR"
chmod 700 "$KS_DIR"

if command -v git >/dev/null 2>&1 && git -C "$KS_DIR" rev-parse --show-toplevel >/dev/null 2>&1; then
  echo "Refusing to write keystore inside a git repository ($KS_DIR)." >&2
  exit 1
fi

read -r -p "Key alias [venky-upload]: " KEY_ALIAS
KEY_ALIAS="${KEY_ALIAS:-venky-upload}"
if [[ ! "$KEY_ALIAS" =~ ^[A-Za-z0-9._-]+$ ]]; then
  echo "Key alias may only contain letters, digits, '.', '_' and '-'." >&2
  exit 1
fi

read -r -p "Certificate CN [VENKY Code Mobile (ai.venky.mobile)]: " CERT_CN
CERT_CN="${CERT_CN:-VENKY Code Mobile (ai.venky.mobile)}"
read -r -p "Organization O [VENKY Code]: " CERT_O
CERT_O="${CERT_O:-VENKY Code}"
read -r -p "Country code C (2 letters, e.g. US or IN) [US]: " CERT_C
CERT_C="${CERT_C:-US}"
if [[ ! "$CERT_C" =~ ^[A-Za-z]{2}$ ]]; then
  echo "Country code must be exactly 2 letters." >&2
  exit 1
fi
for field in "$CERT_CN" "$CERT_O"; do
  if [[ "$field" == *","* || "$field" == *"="* || "$field" == *$'\n'* || "$field" == *$'\r'* ]]; then
    echo "Certificate DN fields must not contain ',', '=' or newlines." >&2
    exit 1
  fi
done
CERT_C_UPPER="$(printf '%s' "$CERT_C" | tr '[:lower:]' '[:upper:]')"
DNAME="CN=${CERT_CN}, O=${CERT_O}, C=${CERT_C_UPPER}"

read -r -s -p "Keystore password (min 12 chars): " KS_PASS
echo
read -r -s -p "Confirm keystore password: " KS_PASS_CONFIRM
echo
if [[ "$KS_PASS" != "$KS_PASS_CONFIRM" ]]; then
  unset KS_PASS_CONFIRM
  echo "Passwords do not match." >&2
  exit 1
fi
unset KS_PASS_CONFIRM
if [[ "${#KS_PASS}" -lt 12 ]]; then
  echo "Keystore password must be at least 12 characters." >&2
  exit 1
fi

read -r -s -p "Key password (leave empty to reuse keystore password): " KEY_PASS
echo
if [[ -z "$KEY_PASS" ]]; then
  KEY_PASS="$KS_PASS"
else
  read -r -s -p "Confirm key password: " KEY_PASS_CONFIRM
  echo
  if [[ "$KEY_PASS" != "$KEY_PASS_CONFIRM" ]]; then
    unset KEY_PASS_CONFIRM
    echo "Key passwords do not match." >&2
    exit 1
  fi
  unset KEY_PASS_CONFIRM
  if [[ "${#KEY_PASS}" -lt 12 ]]; then
    echo "Key password must be at least 12 characters." >&2
    exit 1
  fi
fi

export KS_PASS KEY_PASS
keytool -genkeypair \
  -storetype PKCS12 \
  -keystore "$KS_PATH" \
  -alias "$KEY_ALIAS" \
  -keyalg RSA \
  -keysize 4096 \
  -validity 10000 \
  -dname "$DNAME" \
  -storepass:env KS_PASS \
  -keypass:env KEY_PASS

chmod 600 "$KS_PATH"

FINGERPRINT="$(keytool -list -v -keystore "$KS_PATH" -alias "$KEY_ALIAS" -storepass:env KS_PASS | awk '/SHA256:/ {print $2; exit}')"

echo
echo "Created PKCS12 keystore: $KS_PATH (mode 0600)"
echo "Alias: $KEY_ALIAS"
echo "SHA-256 fingerprint: ${FINGERPRINT:-unavailable}"
echo
echo "IMPORTANT BACKUP REMINDER:"
echo "  Back up $KS_PATH and its password(s) in an encrypted password manager"
echo "  and offline backup immediately. Losing this key permanently breaks in-place"
echo "  updates for sideloaded APKs (and requires an upload-key reset on Google Play)."
echo
echo "Set the GitHub Actions release secrets with:"
echo "  base64 < $(printf '%q' "$KS_PATH") | tr -d '\\n' | gh secret set ANDROID_KEYSTORE_BASE64 -R vv3607527-creator/venky-code"
echo "  gh secret set ANDROID_KEYSTORE_PASSWORD -R vv3607527-creator/venky-code"
echo "  printf '%s' $(printf '%q' "$KEY_ALIAS") | gh secret set ANDROID_KEY_ALIAS -R vv3607527-creator/venky-code"
echo "  gh secret set ANDROID_KEY_PASSWORD -R vv3607527-creator/venky-code"
echo
echo "(gh secret set prompts without echoing when run without stdin for the password secrets.)"
