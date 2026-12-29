#!/usr/bin/env bash
# Development packages only. Keep credentials and production signing out of this path.
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux ]]
case "${1:-}" in
  arm64-v8a|x86_64) abi=$1 ;;
  *) exit 2 ;;
esac
cd mobile
npm ci --no-audit
node --test ../scripts/release/mobile-no-demo.test.mjs
npx --no-install expo prebuild --platform android --no-install
cd android
args=(:app:assembleRelease "-PreactNativeArchitectures=$abi" --max-workers=2 --no-daemon --console=plain)
if ! ./gradlew "${args[@]}" 2>&1 | tee "$RUNNER_TEMP/gradle-qa.log"; then
  # A fresh runner can fail to resolve the toolchain plugin before compiling.
  grep -Eiq 'foojay-resolver-convention|could not resolve.*plugin|could not GET|read timed out|50[234] (Bad Gateway|Service Unavailable|Gateway Timeout)' "$RUNNER_TEMP/gradle-qa.log" || exit 1
  echo '::warning::Repository resolution failed. Retrying once with the same dependencies.'
  ./gradlew "${args[@]}"
fi
