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
            keys = []
            def visit(node, prefix='', depth=0):
                if not isinstance(node, dict) or depth > 5:
                    return
                for k, v in node.items():
                    key = prefix + k
                    if any(term in k.lower() for term in ('screen','display','width','height','scale','deviceidentifier','pearl')):
                        keys.append((key, v if isinstance(v, (int, float, bool)) else type(v).__name__))
                    visit(v, key + '.', depth+1)
            visit(profile)
            print(name, 'screen fields:', keys[:40], 'root keys:', list(profile)[:25])
            if name == 'profile.plist':
                print('Resource inventory:', sorted(os.listdir(os.path.dirname(path)))[:45])
PY
first=$(python3 -c 'import json,sys; print([d["udid"] for k,v in json.load(open(sys.argv[1]))["devices"].items() if "iOS" in k for d in v if d.get("isAvailable") and d["name"].startswith("iPhone") and "Duo" not in d["name"]][-1])' "$RUNNER_TEMP/sim-inventory.json")
xcrun simctl boot "$first"
xcrun simctl bootstatus "$first" -b
if xcrun devicectl device info displays --device "$first" --json-output "$RUNNER_TEMP/displays.json" 2>"$RUNNER_TEMP/display.err"; then
  python3 - "$RUNNER_TEMP/displays.json" <<'PY'
import json, sys
r = json.load(open(sys.argv[1])).get("result", {})
for k, v in r.items():
    if isinstance(v, list):
        for d in v[:8]:
            if isinstance(d, dict):
                print(k, {n: x for n, x in d.items() if any(term in n.lower() for term in ('screen','width','height','scale','orient','id'))})
PY
else
  echo 'CoreDevice display metadata unavailable'
fi
