#!/usr/bin/env bash
set -euo pipefail
# Source the release check so the validated process is still alive for sampling.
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
  xdotool key --clearmodifiers ctrl+comma
  sleep 3
  shot="$out/${QA_LABEL}-settings.png"
  if command -v magick >/dev/null; then magick import -window "$window" "$shot"
  else import -window "$window" "$shot"; fi
  words=$(tesseract "$shot" stdout --psm 11 2>/dev/null)
  grep -Eiq 'settings|general' <<<"$words"
  grep -Eiq 'appearance|providers|skills|updates' <<<"$words"
  echo 'Settings keyboard shortcut and rendered navigation verified'
  xdotool key Escape
  sleep 1
  xdotool key --clearmodifiers ctrl+j
  sleep 3
  temp=$(mktemp --suffix=.png)
  if command -v magick >/dev/null; then magick import -window "$window" "$temp"
  else import -window "$window" "$temp"; fi
  if tesseract "$temp" stdout --psm 11 2>/dev/null | grep -Ei 'terminal|bash|zsh' >/dev/null; then
    echo 'Terminal drawer text detected'
  else
    echo '::warning::Terminal drawer could not be confirmed by OCR'
  fi
  kill -0 "$pid"
fi
