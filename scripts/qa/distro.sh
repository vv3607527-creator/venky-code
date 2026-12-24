#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == Linux ]]
case "$IMAGE" in
  debian:13) install="apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends git passwd xvfb xauth xdotool x11-utils dbus-x11 libfuse2t64 libwebkit2gtk-4.1-0 libayatana-appindicator3-1 libxdo3 xdg-utils fonts-dejavu-core procps imagemagick tesseract-ocr";;
  fedora:44) install="dnf -y install git xorg-x11-server-Xvfb xorg-x11-xauth xdotool xwininfo dbus-x11 fuse-libs webkit2gtk4.1 libayatana-appindicator-gtk3 xdg-utils dejavu-sans-fonts procps-ng ImageMagick tesseract tesseract-langpack-eng";;
  *) exit 2;;
esac
docker build -t qa-distro - <<EOF
FROM $IMAGE
RUN $install
RUN useradd -m -u 1088 qa
USER qa
WORKDIR /home/qa
EOF
mkdir -p qa-images
sudo chown 1088 qa-images
docker run -e QA_INTERACT=true -e QA_LABEL -v "$PWD/qa-images:/home/qa/qa-images" --init --rm --network none --shm-size=1g -e EXPECTED_ARCH -e RUNNER_ENVIRONMENT -e RUNNER_OS \
  -v "$PWD/assets:/input:ro" -v "$PWD/scripts:/home/qa/scripts:ro" qa-distro \
  timeout --kill-after=10 150 bash -exc 'cp -r /input assets; chmod u+w assets; xvfb-run -e /dev/stderr -a -s "-screen 0 1440x940x24" dbus-run-session -- bash scripts/qa/linux.sh'
