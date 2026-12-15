#!/usr/bin/env bash
set -euo pipefail

if [[ ${GITHUB_ACTIONS:-} != true || ${RUNNER_ENVIRONMENT:-} != github-hosted || $(uname -sm) != 'Linux aarch64' ]]; then
  echo 'The candidate RPM check requires a GitHub-hosted Linux ARM64 runner.' >&2
  exit 1
fi

package_directory=$(realpath -- "$(dirname -- "$1")")
rpm_name=$(basename -- "$1")
version=$2
expected_binary=$(sha256sum "$3" | cut -d ' ' -f 1)
image="venky-rpm-test:${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"

# Only Fedora's dependency install uses the network. The candidate runs offline.
docker build --tag "$image" - <<'DOCKERFILE'
FROM registry.fedoraproject.org/fedora@sha256:d86655754061e20cfa6fb01970e1ac6bc9c963898a91ce17777be9030af69849
RUN dnf -y install dbus-daemon gtk3 libayatana-appindicator-gtk3 mesa-dri-drivers webkit2gtk4.1 \
    xdotool xorg-x11-server-Xvfb xorg-x11-xauth dejavu-sans-fonts util-linux && dnf clean all
WORKDIR /input
DOCKERFILE

docker run --rm --network none --init --interactive \
  --mount "type=bind,src=$package_directory/$rpm_name,dst=/input/$rpm_name,readonly" \
  --mount "type=bind,src=$package_directory/$rpm_name.sha256,dst=/input/$rpm_name.sha256,readonly" "$image" \
  bash -s -- "$rpm_name" "$version" "$expected_binary" <<'FEDORA'
set -euo pipefail
cd /input
package=$1
version=$2
expected_binary=$3
test "$(rpm -E %fedora)" = 45
test "$(uname -m)" = aarch64
sha256sum --check --strict "$package.sha256"
test "$(rpm -qp --qf '%{NAME} %{VERSION} %{ARCH}' "$package")" = "venky-code $version aarch64"
if rpm -q venky-code; then
  echo 'A pre-existing RPM would invalidate the installation test.' >&2
  exit 1
fi
test ! -e /usr/bin/venky

dnf --disablerepo='*' --setopt=localpkg_gpgcheck=0 -y install "/input/$package"
test "$(rpm -q --qf '%{NAME} %{VERSION} %{ARCH}' venky-code)" = "venky-code $version aarch64"
rpm --verify venky-code
printf '%s  /usr/bin/venky\n' "$expected_binary" | sha256sum --check --strict
entry='/usr/share/applications/VENKY Code.desktop'
grep -Fx 'Name=VENKY Code' "$entry"
grep -Eq '^Exec=(/usr/bin/)?venky$' "$entry"

profile=$(mktemp -d)
install -d -m 700 "$profile/runtime"
chown -R 65534:65534 "$profile"
setpriv --reuid=65534 --regid=65534 --clear-groups env \
  HOME="$profile" XDG_CONFIG_HOME="$profile/config" XDG_DATA_HOME="$profile/data" \
  XDG_CACHE_HOME="$profile/cache" XDG_RUNTIME_DIR="$profile/runtime" \
  GDK_BACKEND=x11 LIBGL_ALWAYS_SOFTWARE=1 \
  xvfb-run -a dbus-run-session -- bash -s <<'SMOKE'
set -euo pipefail
/usr/bin/venky &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true' EXIT
sleep 15
kill -0 "$pid"
windows=$(timeout 15s xdotool search --onlyvisible --sync --pid "$pid" --name '^VENKY Code$')
xdotool getwindowname "${windows%%$'\n'*}"
test -d "$XDG_DATA_HOME/ai.venky.desktop" || test -d "$XDG_CONFIG_HOME/ai.venky.desktop"
SMOKE

dnf --disablerepo='*' -y remove venky-code
if rpm -q venky-code; then
  echo 'The package is still registered after removal.' >&2
  exit 1
fi
test ! -e /usr/bin/venky
test ! -e "$entry"
if [[ -d '/usr/lib/VENKY Code' ]]; then
  test -z "$(find '/usr/lib/VENKY Code' -type f -print -quit)"
fi
echo 'Fedora ARM64 RPM installation, visible window, fresh profile, and removal passed.'
FEDORA
