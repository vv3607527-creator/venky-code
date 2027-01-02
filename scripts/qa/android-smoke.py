"""Verify the Android app launches cleanly to Sign In with no demo mode present."""
import os
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

assert os.environ['RUNNER_ENVIRONMENT'] == 'github-hosted'
PACKAGE = 'ai.venky.mobile'
FORBIDDEN_DEMO = ('explore the demo', 'exploring the demo', 'leave demo')


def adb(*args, check=True):
    return subprocess.run(
        ['adb', *args],
        check=check,
        capture_output=True,
        timeout=20,
    ).stdout


def dump_ui():
    for _ in range(8):
        time.sleep(1)
        try:
            adb('shell', 'uiautomator', 'dump', '/data/local/tmp/layout.xml')
            xml = adb('exec-out', 'cat', '/data/local/tmp/layout.xml')
            return ET.fromstring(xml)
        except (ET.ParseError, subprocess.SubprocessError):
            continue
    raise RuntimeError('Could not read UI hierarchy from Android emulator')


def assert_sign_in_without_demo():
    last_text = ''
    for _ in range(8):
        root = dump_ui()
        values = []
        for node in root.iter('node'):
            if node.get('package') != PACKAGE:
                continue
            combined = f"{node.get('content-desc', '')} {node.get('text', '')}".strip()
            if combined:
                values.append(combined)
        joined = ' | '.join(values).lower()
        last_text = joined
        for phrase in FORBIDDEN_DEMO:
            if phrase in joined:
                raise AssertionError(f'Unexpected demo mode control found: {phrase!r}')
        if 'venky code' in joined and (
            'sign in with github' in joined
            or 'not configured in this build' in joined
            or "isn't configured in this build" in joined
        ):
            print('Verified Sign In screen with no demo mode controls')
            return
        time.sleep(1)
    raise RuntimeError(f'Expected Sign In screen without demo mode; saw: {last_text[:400]}')


def capture(label):
    time.sleep(1)
    Path('qa-images').mkdir(parents=True, exist_ok=True)
    Path('qa-images', f"{os.environ['PROFILE']}-{label}.png").write_bytes(
        adb('exec-out', 'screencap', '-p')
    )


def pid_of():
    return adb('shell', 'pidof', PACKAGE, check=False).decode().strip()


assert_sign_in_without_demo()
capture('signin')

# Background and resume must keep the app healthy on Sign In without demo controls.
adb('shell', 'input', 'keyevent', 'HOME')
adb('shell', 'am', 'start', '-W', '-n', f'{PACKAGE}/.MainActivity')
assert_sign_in_without_demo()
print('Native app retained Sign In screen across background and resume')

# Force-stop and cold restart must yield a fresh process and still show no demo mode.
original_pid = pid_of()
adb('shell', 'am', 'force-stop', PACKAGE)
assert not pid_of(), 'App process remained alive after force-stop'
adb('shell', 'am', 'start', '-W', '-n', f'{PACKAGE}/.MainActivity')
restarted_pid = pid_of()
assert restarted_pid and restarted_pid != original_pid, f'Expected new PID after cold restart (old={original_pid!r}, new={restarted_pid!r})'
assert_sign_in_without_demo()
capture('cold-restart')
print('Native cold restart verified with no demo mode')
