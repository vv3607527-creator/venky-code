#!/usr/bin/env bash
set -euo pipefail
# Source the release check so the validated process is still alive for sampling.
source scripts/release/check-linux.sh
ps -p "$pid" -o pid,comm,etime,%cpu,rss | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
if [[ ${QA_CAPTURE:-false} == true ]]; then
  mkdir -p "$GITHUB_WORKSPACE/qa-images"
  timeout 20 import -window "$window" "$GITHUB_WORKSPACE/qa-images/linux-$EXPECTED_ARCH.png"
fi
