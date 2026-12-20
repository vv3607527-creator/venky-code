"""Exercise only the built-in offline demo on the disposable Android emulator."""
import os, re, subprocess, time
import xml.etree.ElementTree as ET
from pathlib import Path

assert os.environ['RUNNER_ENVIRONMENT']=='github-hosted'
def adb(*args):
    return subprocess.check_output(['adb',*args],timeout=20)
def find(label,tap=False):
    seen = []
    for _ in range(8):
        time.sleep(1)
        try:
            adb('shell','uiautomator','dump','/data/local/tmp/layout.xml')
            root=ET.fromstring(adb('exec-out','cat','/data/local/tmp/layout.xml'))
        except (ET.ParseError,subprocess.SubprocessError):
            continue
        for n in root.iter('node'):
            if n.get('package')!='com.aicodeking.venky': continue
            value=n.get('content-desc','')+' '+n.get('text','')
            if label.lower() not in value.lower(): continue
            x,y,r,b=map(int,re.findall(r'-?\d+',n.attrib['bounds']))
            if r<=x or b<=y: continue
            if tap: adb('shell','input','tap',str((x+r)//2),str((y+b)//2))
            print('Verified demo control',label)
            return
        seen=[w for w in ['inbox','settings','approve','deny','allow','stop','sign in','demo','passkey','upload','computers','send','question','continue'] if w in ET.tostring(root,encoding='unicode').lower()]
    raise RuntimeError('Expected '+label+'; visible landmarks '+str(seen))
def capture(label):
    time.sleep(1)
    Path('qa-images',os.environ['PROFILE']+'-'+label+'.png').write_bytes(adb('exec-out','screencap','-p'))
find('Explore the demo',True)
find('Fix the flaky upload test')
capture('inbox')
find('Add passkey sign-in',True)
find('simplewebauthn')
capture('approval')
adb('shell','input','keyevent','HOME')
adb('shell','am','start','-W','-n','com.aicodeking.venky/.MainActivity')
find('simplewebauthn')
print('Native demo task retained across background and resume')

# Demo host replies locally. Verify a denied tool request clears without running it.
find('Deny',True)
find('nothing ran')
capture('response')
print('Native demo denial reached the simulated reply')

# A force-stop clears the native process. The demo flag is persisted in app
# storage and must reconnect to the bundled synthetic host on a cold launch.
package = 'com.aicodeking.venky'
original_pid = adb('shell', 'pidof', package).strip()
adb('shell', 'am', 'force-stop', package)
assert not adb('shell', 'pidof', package, '||', 'true').strip()
adb('shell', 'am', 'start', '-W', '-n', package + '/.MainActivity')
assert adb('shell', 'pidof', package).strip() != original_pid
find('Fix the flaky upload test')
find('Add passkey sign-in', True)
find('simplewebauthn')
print('Native cold launch restored persisted demo mode and reconnected to its synthetic workspace')
