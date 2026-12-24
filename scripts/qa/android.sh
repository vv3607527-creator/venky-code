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

export ANDROID_USER_HOME="$RUNNER_TEMP/emu-$PROFILE"
export ANDROID_EMULATOR_HOME="$ANDROID_USER_HOME"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
df -h "$RUNNER_TEMP"
sdkmanager "$image" 'emulator' >/dev/null
name=venky$api
echo no | avdmanager create avd -n "$name" -k "$image" --path "$ANDROID_AVD_HOME/$name.avd"
if [[ ! -f "$ANDROID_AVD_HOME/$name.ini" ]]; then
  test -f "$ANDROID_AVD_HOME/$name.avd/config.ini"
  printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-%s\n' "$ANDROID_AVD_HOME/$name.avd" "$api" > "$ANDROID_AVD_HOME/$name.ini"
fi
# Set the actual framebuffer, not just Android's logical window size. The
# generic AVD otherwise caps the tablet capture at the default display height.
config="$ANDROID_AVD_HOME/$name.avd/config.ini"
sed -i -E '/^(hw\.lcd\.(width|height|density)|skin\.(name|path|dynamic))[[:space:]]*=/d' "$config"
printf '\nhw.lcd.width=%s\nhw.lcd.height=%s\nhw.lcd.density=%s\nskin.dynamic=yes\nskin.name=%s\n' \
  "${size%x*}" "${size#*x}" "$dpi" "$size" >> "$config"
emulator -list-avds | grep -Fx "$name"
# Grant access only to the hosted runner user, after SDK setup.
sudo setfacl -m "u:$USER:rw" /dev/kvm
emulator -accel-check
emulator -avd "$name" -skin "$size" -no-window -no-snapshot -no-audio -no-boot-anim -gpu swiftshader -no-metrics >"$RUNNER_TEMP/emulator.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
adb start-server
for n in {1..120}; do
  kill -0 "$pid" || { tail -25 "$RUNNER_TEMP/emulator.log"; exit 1; }
  if adb get-state 2>/dev/null | grep -q device; then break; fi
  sleep 2
done
timeout 180 bash -c 'until adb shell getprop sys.boot_completed | grep -q 1; do sleep 2; done'
adb shell wm size
adb shell wm density
adb shell input keyevent 82
adb shell getprop ro.build.version.sdk | tr -d '\r' | grep -Fx "$api"
if [[ ${PREFLIGHT:-} == true ]]; then exit 0; fi
pkg=ai.venky.mobile
adb install mobile/android/app/build/outputs/apk/release/app-release.apk
adb shell am start -W -n "$pkg/.MainActivity"
sleep 12
adb shell pidof "$pkg" || { adb logcat -d -b crash -t 35; exit 1; }
adb shell input swipe 480 980 480 480 400
adb shell input keyevent HOME
adb shell am start -W -n "$pkg/.MainActivity"
resumed=false
for _ in $(seq 1 15); do
  if adb shell dumpsys activity activities | grep -E '(ResumedActivity|topResumedActivity)' | grep -F "$pkg"; then
    resumed=true
    break
  fi
  sleep 1
done
if [[ $resumed != true ]]; then
  echo "::error::$pkg did not return to resumed state within 15s"
  adb shell dumpsys activity activities | grep -E '(ResumedActivity|topResumedActivity)' || true
  exit 1
fi
adb shell dumpsys meminfo "$pkg" | grep 'TOTAL'
mkdir -p qa-images
adb exec-out screencap -p > "qa-images/$PROFILE.png"
python3 scripts/qa/android-smoke.py
adb uninstall "$pkg" | grep -Fx Success
if adb shell pm path "$pkg" | grep -q "^package:"; then
  echo "::error::Android package is still registered after uninstall"
  exit 1
fi
observed=$(node -e 'const png=require("node:fs").readFileSync(process.argv[1]); console.log(png.readUInt32BE(16)+"x"+png.readUInt32BE(20))' "qa-images/$PROFILE.png")
echo "Android API $api $PROFILE requested $size and captured $observed."
if [[ $observed != "$size" ]]; then echo "::error::Emulator capture differs from requested size ($observed vs $size)"; exit 1; fi
echo "Android API $api x86_64 virtual device passed install, launch, Sign In (no demo mode), resume, cold restart, and uninstall. Requested $size and captured $observed." >> "$GITHUB_STEP_SUMMARY"
