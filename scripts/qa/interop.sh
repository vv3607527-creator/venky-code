#!/usr/bin/env bash
# Build only the production framing module, using the desktop lockfile.
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux ]]
dir=$(mktemp -d "$RUNNER_TEMP/interop.XXXXXX")
mkdir "$dir/src"
cp src-tauri/src/remote/crypto.rs "$dir/src/crypto.rs"
cp src-tauri/Cargo.lock "$dir/"
cat > "$dir/Cargo.toml" <<'EOF'
[package]
name = "venky-interop"
version = "0.0.0"
edition = "2021"
[dependencies]
EOF
grep -E '^(base64|sha2|hkdf|x25519-dalek|chacha20poly1305) =' src-tauri/Cargo.toml >> "$dir/Cargo.toml"
cat > "$dir/src/main.rs" <<'EOF'
#![allow(dead_code)]
mod crypto;
type Result<T> = std::result::Result<T, String>;
use crypto::{pair_key, public_key, open};
use x25519_dalek::StaticSecret;
fn main() {
    let a = StaticSecret::from([1u8; 32]);
    let b = StaticSecret::from([2u8; 32]);
    let first = "11111111-1111-4111-8111-111111111111";
    let second = "22222222-2222-4222-8222-222222222222";
    let key = pair_key(&b, second, &public_key(&a), first).unwrap();
    let frame = std::env::args().nth(1).unwrap();
    assert_eq!(open(&key, first, second, &frame).unwrap(), br#"{"type":"req"}"#);
    println!("Rust opened the synthetic mobile frame");
}
EOF
frame=$(node --input-type=module <<'EOF'
import {pairKey, publicKey, seal} from './mobile/src/connect/crypto.ts'
const a='11111111-1111-4111-8111-111111111111', b='22222222-2222-4222-8222-222222222222'
const key=pairKey(new Uint8Array(32).fill(1),a,publicKey(new Uint8Array(32).fill(2)),b)
console.log(seal(key,a,b,'{"type":"req"}',new Uint8Array(24).fill(7)))
EOF
)
cargo run --quiet --manifest-path "$dir/Cargo.toml" -- "$frame"
echo "Verified synthetic fixture: $frame"
