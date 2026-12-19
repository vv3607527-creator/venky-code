#!/usr/bin/env bash
# Embed Rust package metadata in the release executable for Syft's binary cataloger.
set -euo pipefail
case "$1" in
  aarch64-apple-darwin) sha=1bbebe331e6e3f97e9dbfdf9394b2604c725b80aafa66c5c991b89478f92f3c7 ;;
  x86_64-apple-darwin) sha=51d3ff6d196438347c7e74a08290cf5113eac788146183a80a24918f29cfc468 ;;
  aarch64-unknown-linux-gnu) sha=a5c316bafde3585b85c55c568dbb9153f144f7dbbaa6c663c2a9037e3df66fe9 ;;
  x86_64-unknown-linux-gnu) sha=b45933cd4e6ad7be0b70bf62de81efd7ff33c6d254bfba059137aa0a6a9b6783 ;;
  *) exit 1 ;;
esac
dir=$(mktemp -d "$RUNNER_TEMP/auditable.XXXXXX")
cd "$dir"
curl -fsSL --retry 3 -o tool.tar.xz "https://github.com/rust-secure-code/cargo-auditable/releases/download/v0.7.8/cargo-auditable-$1.tar.xz"
echo "$sha  tool.tar.xz" | shasum -a 256 -c -
tar -xJf tool.tar.xz --strip-components=1 "cargo-auditable-$1/cargo-auditable"
cat > build-with-inventory <<'RUNNER'
#!/bin/sh
exec cargo auditable "$@"
RUNNER
chmod +x build-with-inventory
echo "$dir" >> "$GITHUB_PATH"
echo "VENKY_AUDITABLE_RUNNER=$dir/build-with-inventory" >> "$GITHUB_ENV"
