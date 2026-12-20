#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_OS == macOS && $RUNNER_ENVIRONMENT == github-hosted ]]
xcodebuild -version
xcrun simctl list -j > "$RUNNER_TEMP/sim-inventory.json"
python3 - "$RUNNER_TEMP/sim-inventory.json" <<'PY'
import json, os, subprocess, sys
data = json.load(open(sys.argv[1]))
types = {item.get('identifier'): item for item in data['devicetypes']}
for runtime, devices in data['devices'].items():
    if 'iOS' not in runtime:
        continue
    phones = [item for item in devices if item.get('isAvailable') and item['name'].startswith('iPhone')]
    if phones:
        device = phones[-1]
        devtype = device.get('deviceTypeIdentifier', '')
        record = types.get(devtype, {})
        bundle = record.get('bundlePath', '')
        print(runtime.split('.')[-1], device['name'], 'type key:', bool(devtype), 'type record:', bool(record), 'bundle available:', os.path.isdir(bundle))
        for name in ('profile.plist', 'capabilities.plist'):
            relatives = ('Contents/Resources/' + name, 'Resources/' + name, name)
            path = next((os.path.join(bundle, r) for r in relatives if bundle and os.path.isfile(os.path.join(bundle, r))), None)
            if not path:
                print(name, 'missing')
                continue
            result = subprocess.run(['/usr/bin/plutil', '-convert', 'json', '-o', '-', path], capture_output=True)
            if result.returncode:
                print(name, 'conversion failed')
                continue
            profile = json.loads(result.stdout)
            print(name, os.path.relpath(path,bundle), {k: v for k, v in profile.items()
                  if k in ('mainScreenWidth', 'mainScreenHeight', 'mainScreenScale')},
                  'screen fields:', [k for k in profile if 'screen' in k.lower() or 'display' in k.lower()])
PY
