#!/usr/bin/env bash
set -euo pipefail
export GH_NO_UPDATE_NOTIFIER=1 GH_NO_EXTENSION_UPDATE_NOTIFIER=1 GH_PROMPT_DISABLED=1
repo=vv3607527-creator/venky-code
ref=${QA_REF:-${GITHUB_REF_NAME:-codex/venky-cross-platform-qa}}
case "${1:-}" in
  native|native-mac26|extras-rust|tools-rust|sim-rust|xcode-rust|sim-isolated|sim-headless|sim-duo-headless|sim-phone-isolated|sim-host-control|sim-inventory|inventory|companion|safari-pwa|safari-control|browser-complete|browser-extras|site-browser|site-webkit-intel|site-linux|published-android|evidence|recheck|diagnose|diagnose-webkit|retry-chrome|retry-webkit|android-both|avd|regression|sanitizer|web|ci|chromium|webkit|visual|android|android-tablet|mobile|audit|patch-preview|dashboard|simulator|linux|linux-arm|windows|windows-arm|mac-arm|mac-intel|debian|fedora|desktop|desktop-final|qa-development|qa-packages|linux-ui|linux-ui-x64|linux-x64-final|windows-ui|windows-ui-x64|windows-ui-arm|windows-pty|candidate) ;;
  *) echo "Specify a documented lane" >&2; exit 2;;
esac
[[ $ref =~ ^[A-Za-z0-9._/-]+$ && $ref != *..* ]] || exit 2
[[ $(gh api "repos/$repo" --jq .visibility) == public ]] || exit 1
cache=$(gh api "repos/$repo/actions/cache/usage" --jq .active_caches_size_in_bytes)
[[ $cache =~ ^[0-9]+$ ]] || exit 1
if (( cache >= 10000000000 )); then
  # Only permit reviewed jobs without Actions cache writes above this limit.
  case "$1" in
    dashboard|native-mac26|companion|mobile|qa-development) echo "Cache threshold reached. Cache-free lane only." ;;
    *) echo "Cache threshold reached" >&2; exit 1 ;;
  esac
fi
echo "QA $repo $ref $1 • cache $cache bytes"
gh api "repos/$repo/actions/artifacts?per_page=100" --jq '"Active bytes in last 100 artifacts: " + (([.artifacts[]|select(.expired==false)|.size_in_bytes]|add // 0)|tostring)'
case "${2:---check}" in
  --check) exit 0 ;;
  --dispatch)
    params=()
    case "$1" in
      recheck|retry-chrome|retry-webkit)
        [[ ${QA_PREVIOUS:-} =~ ^[0-9]+$ ]] || { echo 'Set QA_PREVIOUS to the full regression run ID' >&2; exit 2; }
        params+=(-f "inputs[previous]=$QA_PREVIOUS");;
      diagnose|diagnose-webkit)
        [[ -n ${QA_CASES:-} ]] || { echo 'Set QA_CASES to test locations' >&2; exit 2; }
        params+=(-f "inputs[locations]=$QA_CASES");;
    esac
    gh api "repos/$repo/actions/workflows/ci.yml/dispatches" -f "ref=$ref" -f "inputs[lab]=$1" "${params[@]}" -F return_run_details=true;;
  *) exit 2;;
esac
