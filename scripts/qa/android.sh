#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux ]]
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
if [[ $PROFILE == tablet ]]; then
  api=35; size=1600x2560; dpi=320
else
  api=33; size=1080x1920; dpi=420
fi
image="system-images;android-$api;google_apis;x86_64"
[[ -c /dev/kvm ]] || { echo "::error::KVM unavailable"; exit 1; }
sudo apt-get install -y acl
sudo setfacl -m "u:$USER:rw" /dev/kvm
sdkmanager "$image" 'emulator' >/dev/null
echo no | avdmanager create avd -n venky -k "$image"
emulator @venky -no-window -no-snapshot -no-audio -no-boot-anim -gpu swiftshader_indirect -no-metrics >"$RUNNER_TEMP/emulator.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
timeout 240 adb wait-for-device || { tail -25 "$RUNNER_TEMP/emulator.log"; exit 1; }
timeout 180 bash -c 'until adb shell getprop sys.boot_completed | grep -q 1; do sleep 2; done'
adb shell wm size "$size"
adb shell wm density "$dpi"
adb shell input keyevent 82
pkg=com.aicodeking.venky
adb install mobile/android/app/build/outputs/apk/release/app-release.apk
adb shell am start -W -n "$pkg/.MainActivity"
sleep 12
adb shell pidof "$pkg"
adb shell input swipe 480 980 480 480 400
adb shell input keyevent HOME
adb shell am start -W -n "$pkg/.MainActivity"
sleep 4
adb shell dumpsys activity activities | grep -E '(ResumedActivity|topResumedActivity)' | grep -F "$pkg"
adb shell dumpsys meminfo "$pkg" | grep 'TOTAL'
adb exec-out screencap -p > "$RUNNER_TEMP/android.png"
adb uninstall "$pkg"
echo "Android API $api $size x86_64 virtual device passed install, launch, resume and uninstall." >> "$GITHUB_STEP_SUMMARY"
