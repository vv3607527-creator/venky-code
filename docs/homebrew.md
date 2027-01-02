# Homebrew

VENKY Code has an official tap,
[vv3607527-creator/homebrew-venky](https://github.com/vv3607527-creator/homebrew-venky).

```sh
brew install --cask vv3607527-creator/homebrew-venky/venky   # macOS 12+, Apple silicon or Intel
brew install vv3607527-creator/homebrew-venky/venky          # Linux x86_64 or aarch64
```

## What it installs

- `Casks/venky.rb` installs `VENKY Code.app` from the release's
  `VENKY-macOS-arm64.dmg` or `VENKY-macOS-x64.dmg`, checked against the
  sha256 in the cask. It sets `auto_updates true` because VENKY Code updates itself,
  so `brew upgrade` leaves it alone unless you pass `--greedy`.
  `brew uninstall --zap --cask venky` also removes VENKY Code's own data under
  `~/Library` (the `ai.venky.desktop` folders, caches, preferences and WebKit
  storage). It never touches your projects or `~/VENKY Code Chats`.
- `Formula/venky.rb` installs `VENKY-Linux-x86_64.AppImage` or
  `VENKY-Linux-aarch64.AppImage` as `bin/venky`. It is Linux-only
  (`depends_on :linux`); on macOS use the cask. AppImages may need FUSE 2 (`libfuse2`).

The cask has no preflight or postflight scripts and does not remove the quarantine
flag, so macOS blocks unsigned/ad-hoc preview builds on first launch (**Open Anyway**
does not always clear ad-hoc builds; run
`xattr -dr com.apple.quarantine "/Applications/VENKY Code.app"` once, or wait for a
Developer ID signed and notarized production release).

Once published to npm, `npx venky-code` (**pending npm publication — not yet operational**)
will offer an alternative terminal installer.

## How it stays current

The tap updates itself, so releasing VENKY Code requires no manual commit here. Its
`.github/workflows/update.yml` runs every 3 hours, on demand (`workflow_dispatch`), and
optionally on `repository_dispatch` (`venky-release`) when `HOMEBREW_TAP_TOKEN` is
configured in `vv3607527-creator/venky-code`. It:

1. reads the latest release tag of `vv3607527-creator/venky-code` with `gh api`
   (exiting cleanly if no release exists yet) and stops unless it matches
   `^v\d+\.\d+\.\d+$`;
2. downloads the four macOS and Linux `.sha256` files from that release and checks
   that each holds a 64-character hex digest;
3. rewrites the version and checksums in the cask and formula, and commits and pushes
   only if something changed, using the tap's own `GITHUB_TOKEN`
   (`permissions: contents: write`).

Release values reach the scripts only through environment variables, never inline in
`run:`, and every action is pinned to a commit SHA. `.github/workflows/test.yml` runs
`brew style` and `brew audit --strict` on the cask and formula for every push and pull
request.

The cask and formula name the release assets, so renaming a macOS or Linux asset in
`release.yml` breaks the tap until it is updated as well.

## Credits

The tap was proposed and first built by Samuel Jędrzejewski
([@238SAMIxD](https://github.com/238SAMIxD)) in issue #85 and PR #90.
