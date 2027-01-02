"""Verify a single public QA run on a fresh hosted runner. Never extract installers."""
from hashlib import sha256
from io import BytesIO
import json
import os
import subprocess
from zipfile import ZipFile

FILES = {
    "windows-x86_64": "VENKY-Windows-x64-setup.exe",
    "windows-aarch64": "VENKY-Windows-arm64-setup.exe",
    "linux-x86_64": "VENKY-Linux-x86_64.AppImage",
    "linux-aarch64": "VENKY-Linux-aarch64.AppImage",
    "darwin-x86_64": "VENKY-macOS-x64.dmg",
    "darwin-aarch64": "VENKY-macOS-arm64.dmg",
    "android-arm64": "VENKY-Android-arm64-development.apk",
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def api(path):
    return subprocess.check_output(["gh", "api", f"repos/{repo}/actions/{path}"])


def verify(target, artifact):
    filename = FILES[target]
    require(not artifact["expired"], "expired")
    require(artifact["workflow_run"]["head_sha"] == revision, "wrong workflow source")
    raw = api(f"artifacts/{artifact['id']}/zip")
    require(len(raw) == artifact["size_in_bytes"], "wrong ZIP size")
    digest = "sha256:" + sha256(raw).hexdigest()
    require(digest == artifact["digest"], "wrong ZIP digest")
    with ZipFile(BytesIO(raw)) as archive:
        names = [filename, filename + ".sha256", "provenance.txt"]
        require(sorted(archive.namelist()) == sorted(names), "unexpected archive entries")
        provenance = dict(line.split("=", 1) for line in archive.read(names[2]).decode().splitlines())
        require(provenance["source_commit"] == revision, "wrong source")
        if target == "android-arm64":
            require(provenance["abi"] == "arm64-v8a", "wrong Android ABI")
        else:
            require(provenance["target"] == target, "wrong desktop target")
        package = archive.read(filename)
        checksum = sha256(package).hexdigest()
        require(archive.read(names[1]).decode().split() == [checksum, filename], "wrong checksum")
        if target.startswith("linux-"):
            machine = 183 if target.endswith("aarch64") else 62
            require(package[:4] == b"\x7fELF" and int.from_bytes(package[18:20], "little") == machine,
                    "wrong AppImage ELF")
        elif target.startswith("windows-"):
            require(package.startswith(b"MZ"), "wrong NSIS header")
        elif target.startswith("darwin-"):
            require(package[-512:-508] == b"koly", "wrong DMG trailer")
        else:
            with ZipFile(BytesIO(package)) as apk:
                require("assets/index.android.bundle" in apk.namelist(), "missing embedded JS")
                bundle = apk.read("assets/index.android.bundle")
                require(len(bundle) > 0, "empty embedded JS")
                for marker in (b"EXPO_PUBLIC_VENKYCODE_DEMO", b"Explore the demo", b"Exploring the demo",
                               b"Leave demo", b"demo-host", b"demo-on"):
                    require(marker not in bundle, "legacy demo marker inside APK")
                require({p.split("/")[1] for p in apk.namelist() if p.startswith("lib/") and p.endswith(".so")}
                        == {"arm64-v8a"}, "wrong APK libraries")
    print("PACKAGE_VERIFIED", json.dumps(dict(target=target, file=filename, sha256=checksum,
          size=len(package), zip_sha256=digest, zip_size=len(raw), artifact=artifact["id"],
          created=artifact["created_at"], expires=artifact["expires_at"], source=revision)))


if __name__ == "__main__":
    require(os.environ["RUNNER_ENVIRONMENT"] == "github-hosted", "hosted runners only")
    repo = os.environ["GITHUB_REPOSITORY"]
    run = os.environ["GITHUB_RUN_ID"]
    revision = os.environ["GITHUB_SHA"]
    items = json.loads(api(f"runs/{run}/artifacts?per_page=100"))["artifacts"]
    errors = []
    for target in FILES:
        try:
            matches = [a for a in items if a["name"] == "qa-package-" + target]
            require(len(matches) == 1, "missing or duplicate package")
            verify(target, matches[0])
        except Exception as error:
            errors.append(f"{target}: {error}")
    if errors:
        raise SystemExit("\n".join(errors))
