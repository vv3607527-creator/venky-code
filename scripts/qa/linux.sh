#!/usr/bin/env bash
set -euo pipefail
# Source the release check so the validated process is still alive for sampling.
# A virtual X display has no DMA-BUF target on the Ubuntu x64 host.
if [[ ${QA_LABEL:-} == linux && ${QA_INTERACT:-false} == true ]]; then
  export WEBKIT_DISABLE_DMABUF_RENDERER=1
fi
source scripts/release/check-linux.sh
ps -p "$pid" -o pid,comm,etime,%cpu,rss | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
if [[ ${QA_CAPTURE:-false} == true ]]; then
  mkdir -p "$GITHUB_WORKSPACE/qa-images"
  timeout 20 import -window "$window" "$GITHUB_WORKSPACE/qa-images/linux-$EXPECTED_ARCH.png"
fi
if [[ ${QA_INTERACT:-false} == true ]]; then
  # The dedicated X server has only this candidate window. Do not capture the desktop.
  out="${GITHUB_WORKSPACE:-/home/qa}/qa-images"
  mkdir -p "$out"
  xdotool windowfocus --sync "$window"
  [[ $(xdotool getwindowfocus) == "$window" ]]
  xdotool key --clearmodifiers Escape
  sleep 1
  shot="$out/${QA_LABEL}-settings.png"
  visible=false
  for attempt in 1 2 3 4 5; do
    if (( attempt == 1 || attempt == 4 )); then
      [[ $(xdotool getwindowfocus) == "$window" ]]
      xdotool key --clearmodifiers --delay 75 ctrl+comma
    fi
    sleep 2
    if command -v magick >/dev/null; then magick import -window "$window" "$shot"
    else import -window "$window" "$shot"; fi
    words=$(tesseract "$shot" stdout --psm 11 2>/dev/null)
    if [[ $QA_LABEL == linux ]]; then
      # On 22.04 small light-on-dark sidebar labels can disappear in sparse OCR.
      words+=
    if [[ $attempt == 2 || $attempt == 5 ]]; then
      identify -format 'Window %wx%h range %[min]-%[max] stddev %[standard-deviation]\n' "$shot" || true
      for token in venky project settings appearance general update task welcome keyboard preferences new chat provider agent; do
        if grep -iq "$token" <<<"$words"; then echo "Visible landmark $token"; fi
      done
    fi
    if grep -Eiq 'settings|general' <<<"$words" && grep -Eiq 'appearance|providers|skills|updates|keyboard shortcuts' <<<"$words"; then
      visible=true
      echo "Settings visible at sample $attempt"
      break
    fi
  done
  if [[ $visible != true ]]; then echo '::error::Settings navigation landmarks missing'; exit 1; fi
  echo 'Settings keyboard shortcut and rendered navigation verified'
  xdotool key Escape
  sleep 1
  # "Open a project before starting a terminal" also contains "terminal".
  # Prove the shell's working directory and side effect in an empty runner project.
  fixture=$(mktemp -d /tmp/OrbitFixtureXXXXXX)
  git init -q "$fixture"
  echo baseline > "$fixture/fixture.txt"
  git -C "$fixture" add fixture.txt
  git -C "$fixture" -c user.name=Fixture -c user.email=qa@example.invalid commit -qm baseline
  focus() {
    [[ $(xdotool getwindowfocus) == "$window" && $(xdotool getwindowpid "$window") == "$pid" ]]
  }
  read_window() {
    local temp
    temp=$(mktemp --suffix=.png)
    if command -v magick >/dev/null; then magick import -window "$window" "$temp"
    else import -window "$window" "$temp"; fi
    tesseract "$temp" stdout --psm 11 2>/dev/null
  }
  focus
  xdotool key --clearmodifiers ctrl+k
  sleep 1
  xdotool type --delay 55 'Open project'
  xdotool key Return
  sleep 1
  focus
  words=$(read_window)
  grep -Eiq 'project folder|open project|browse' <<<"$words" || { echo '::error::Open project dialog missing'; exit 1; }
  xdotool type --delay 45 "$fixture"
  xdotool key Return
  sleep 4
  focus
  words=$(read_window)
  for token in orbit fixture project terminal chat task agent choose; do
    if grep -iq "$token" <<<"$words"; then echo "Workspace landmark $token"; fi
  done
  xdotool key --clearmodifiers ctrl+j
  sleep 4
  focus
  # The command cannot write outside the fixture if the shell starts elsewhere.
  xdotool type --delay 35 "cd . && test \"\$PWD\" = '$fixture' && echo native >> fixture.txt && git status --porcelain > .git/qa-result"
  xdotool key Return
  for n in {1..14}; do [[ -s $fixture/.git/qa-result ]] && break; sleep 1; done
  if [[ ! -s $fixture/.git/qa-result ]]; then
    words=$(read_window)
    for token in orbit fixture project terminal bash command open agent chat starting; do
      if grep -iq "$token" <<<"$words"; then echo "Terminal landmark $token"; fi
    done
    echo "::error::No terminal marker in fixture"
    exit 1
  fi
  grep -Fxq ' M fixture.txt' "$fixture/.git/qa-result"
  grep -Fxq native "$fixture/fixture.txt"
  echo 'Native workspace, terminal command, file write and Git status verified'
  kill -0 "$pid"
fi
\n'$(convert "$shot" -colorspace Gray -negate -resize 200% -contrast-stretch 1%x1% png:- | tesseract stdin stdout --psm 6 2>/dev/null)
    fi
    if [[ $attempt == 2 || $attempt == 5 ]]; then
      identify -format 'Window %wx%h range %[min]-%[max] stddev %[standard-deviation]\\n' "$shot" || true
      for token in venky project settings appearance general update task welcome keyboard preferences new chat provider agent; do
        if grep -iq "$token" <<<"$words"; then echo "Visible landmark $token"; fi
      done
    fi
    if grep -Eiq 'settings|general' <<<"$words" && grep -Eiq 'appearance|providers|skills|updates' <<<"$words"; then
      visible=true
      echo "Settings visible at sample $attempt"
      break
    fi
  done
  if [[ $visible != true ]]; then echo '::error::Settings navigation landmarks missing'; exit 1; fi
  echo 'Settings keyboard shortcut and rendered navigation verified'
  xdotool key Escape
  sleep 1
  # "Open a project before starting a terminal" also contains "terminal".
  # Prove the shell's working directory and side effect in an empty runner project.
  fixture=$(mktemp -d /tmp/OrbitFixtureXXXXXX)
  git init -q "$fixture"
  echo baseline > "$fixture/fixture.txt"
  git -C "$fixture" add fixture.txt
  git -C "$fixture" -c user.name=Fixture -c user.email=qa@example.invalid commit -qm baseline
  focus() {
    [[ $(xdotool getwindowfocus) == "$window" && $(xdotool getwindowpid "$window") == "$pid" ]]
  }
  read_window() {
    local temp
    temp=$(mktemp --suffix=.png)
    if command -v magick >/dev/null; then magick import -window "$window" "$temp"
    else import -window "$window" "$temp"; fi
    tesseract "$temp" stdout --psm 11 2>/dev/null
  }
  focus
  xdotool key --clearmodifiers ctrl+k
  sleep 1
  xdotool type --delay 55 'Open project'
  xdotool key Return
  sleep 1
  focus
  words=$(read_window)
  grep -Eiq 'project folder|open project|browse' <<<"$words" || { echo '::error::Open project dialog missing'; exit 1; }
  xdotool type --delay 45 "$fixture"
  xdotool key Return
  sleep 4
  focus
  words=$(read_window)
  for token in orbit fixture project terminal chat task agent choose; do
    if grep -iq "$token" <<<"$words"; then echo "Workspace landmark $token"; fi
  done
  xdotool key --clearmodifiers ctrl+j
  sleep 4
  focus
  # The command cannot write outside the fixture if the shell starts elsewhere.
  xdotool type --delay 35 "cd . && test \"\$PWD\" = '$fixture' && echo native >> fixture.txt && git status --porcelain > .git/qa-result"
  xdotool key Return
  for n in {1..14}; do [[ -s $fixture/.git/qa-result ]] && break; sleep 1; done
  if [[ ! -s $fixture/.git/qa-result ]]; then
    words=$(read_window)
    for token in orbit fixture project terminal bash command open agent chat starting; do
      if grep -iq "$token" <<<"$words"; then echo "Terminal landmark $token"; fi
    done
    echo "::error::No terminal marker in fixture"
    exit 1
  fi
  grep -Fxq ' M fixture.txt' "$fixture/.git/qa-result"
  grep -Fxq native "$fixture/fixture.txt"
  echo 'Native workspace, terminal command, file write and Git status verified'
  kill -0 "$pid"
fi
