#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
arch=$EXPECTED_ARCH
if [[ $arch == arm64 ]]; then arch=aarch64; fi
app="$PWD/src-tauri/target/$arch-apple-darwin/release/bundle/macos/VENKY Code.app"
codesign --verify --strict --deep "$app"
fixture=$(mktemp -d /tmp/OrbitFixtureXXXXXX)
fixture=$(cd "$fixture" && pwd -P)
git init -q "$fixture"
echo baseline > "$fixture/fixture.txt"
git -C "$fixture" add fixture.txt
git -C "$fixture" -c user.name=Fixture -c user.email=qa@example.invalid commit -qm baseline
probe=$(mktemp -d "$RUNNER_TEMP/ui-test.XXXXXX")
cp scripts/qa/MacTests.swift "$probe/"
cd "$probe"
if [[ $EXPECTED_ARCH == arm64 ]]; then
  export DEVELOPER_DIR=/Applications/Xcode_26.3.app/Contents/Developer
fi
xcodebuild -version
cat > main.swift <<'SWIFT'
import AppKit
import WebKit
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let win = NSWindow(contentRect:NSRect(x:0,y:0,width:550,height:260),styleMask:[.titled,.closable],backing:.buffered,defer:false)
let field = NSTextField(frame:NSRect(x:50,y:110,width:440,height:28))
field.setAccessibilityLabel("Test input")
let useWeb = CommandLine.arguments.contains("--qa-web")
if useWeb {
    let web = WKWebView(frame:NSRect(x:0,y:0,width:550,height:260))
    win.contentView = web
    web.loadHTMLString("""
    <dialog><input id="entry" aria-label="Reference input"><p id="marker"></p></dialog>
    <p id="done"></p>
    <script>
    const modal = document.querySelector('dialog')
    modal.showModal()
    document.addEventListener('keydown', event => {
        if (event.metaKey && event.key === ',') {
            event.preventDefault()
            document.getElementById('marker').textContent = 'comma received'
        }
    })
    modal.addEventListener('cancel', () => document.getElementById('done').textContent = 'escape received')
    </script>
    """,baseURL:nil)
} else {
    win.contentView?.addSubview(field)
}
win.title = "Synthetic Keyboard Control"
win.isReleasedWhenClosed = false
win.center()
win.makeKeyAndOrderFront(nil)
if !useWeb { win.makeFirstResponder(field) }
app.activate()
app.run()
SWIFT
python3 - "$app" "$fixture" <<'PY'
import json, pathlib, sys
root=pathlib.Path('Probe.xcodeproj')
schemes=root/'xcshareddata'/'xcschemes'
schemes.mkdir(parents=True)
with open('MacTests.swift','a') as f:
    print('\nprivate let appPath = '+json.dumps(sys.argv[1])+'\nprivate let fixture = '+json.dumps(sys.argv[2]),file=f)
objects={}
def obj(isa,**attrs):
    key=f'{len(objects)+1:024X}'
    objects[key]=dict(isa=isa,**attrs)
    return key
def configs(settings):
    return obj('XCConfigurationList',buildConfigurations=[obj('XCBuildConfiguration',name=n,buildSettings=settings) for n in ['Debug','Release']],defaultConfigurationIsVisible=0,defaultConfigurationName='Debug')
sources=[]
products=[]
def target(name,src,tests):
    file=obj('PBXFileReference',path=src,sourceTree='<group>',lastKnownFileType='sourcecode.swift')
    sources.append(file)
    build=obj('PBXBuildFile',fileRef=file)
    prod=obj('PBXFileReference',path=name+('.xctest' if tests else '.app'),explicitFileType='wrapper.cfbundle' if tests else 'wrapper.application',sourceTree='BUILT_PRODUCTS_DIR')
    products.append(prod)
    settings=dict(PRODUCT_BUNDLE_IDENTIFIER='invalid.example.'+name,PRODUCT_NAME=name,GENERATE_INFOPLIST_FILE='YES',CODE_SIGN_STYLE='Manual',CODE_SIGN_IDENTITY='-',ENABLE_HARDENED_RUNTIME='YES',SWIFT_VERSION='5.0',CURRENT_PROJECT_VERSION='1',MARKETING_VERSION='1.0')
    if tests: settings.update(TEST_TARGET_NAME='KeyboardControl',LD_RUNPATH_SEARCH_PATHS='$(inherited) @executable_path/../Frameworks @loader_path/../Frameworks')
    return obj('PBXNativeTarget',name=name,productName=name,productReference=prod,productType='com.apple.product-type.'+('bundle.ui-testing' if tests else 'application'),buildConfigurationList=configs(settings),buildRules=[],dependencies=[],buildPhases=[obj('PBXSourcesBuildPhase',files=[build],buildActionMask=2147483647,runOnlyForDeploymentPostprocessing=0),obj('PBXFrameworksBuildPhase',files=[],buildActionMask=2147483647,runOnlyForDeploymentPostprocessing=0)])
app=target('KeyboardControl','main.swift',False)
tests=target('MacTests','MacTests.swift',True)
group=obj('PBXGroup',sourceTree='<group>',name='Products',children=products)
main=obj('PBXGroup',sourceTree='<group>',children=sources+[group])
proj=obj('PBXProject',attributes={'TargetAttributes':{tests:{'TestTargetID':app}}},buildConfigurationList=configs(dict(SDKROOT='macosx',MACOSX_DEPLOYMENT_TARGET='15.0',CLANG_ENABLE_MODULES='YES')),mainGroup=main,productRefGroup=group,projectDirPath='',projectRoot='',developmentRegion='en',knownRegions=['en','Base'],compatibilityVersion='Xcode 14.0',targets=[app,tests])
proxy=obj('PBXContainerItemProxy',containerPortal=proj,proxyType=1,remoteGlobalIDString=app,remoteInfo='KeyboardControl')
objects[tests]['dependencies']=[obj('PBXTargetDependency',target=app,targetProxy=proxy)]
def openstep(value):
    if isinstance(value,dict):
        return "{\n"+"".join(str(k)+" = "+openstep(v)+";\n" for k,v in value.items())+"}"
    if isinstance(value,list): return "("+"".join(openstep(v)+"," for v in value)+")"
    return json.dumps(str(value))
(root/'project.pbxproj').write_text('// !$*UTF8*$!\n'+openstep(dict(archiveVersion=1,objectVersion=56,classes={},objects=objects,rootObject=proj))+'\n')
def ref(key):
    n=objects[key]
    return '<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="'+key+'" BuildableName="'+objects[n['productReference']]['path']+'" BlueprintName="'+n['name']+'" ReferencedContainer="container:Probe.xcodeproj"/>'
entries=''.join('<BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="NO" buildForArchiving="NO" buildForAnalyzing="YES">'+ref(key)+'</BuildActionEntry>' for key in [app,tests])
(schemes/'Probe.xcscheme').write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<Scheme version="1.7">
<BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES"><BuildActionEntries>{entries}</BuildActionEntries></BuildAction>
<TestAction buildConfiguration="Debug" shouldUseLaunchSchemeArgsEnv="YES"><Testables><TestableReference skipped="NO" parallelizable="NO">{ref(tests)}</TestableReference></Testables></TestAction>
<LaunchAction buildConfiguration="Debug"><BuildableProductRunnable runnableDebuggingMode="0">{ref(app)}</BuildableProductRunnable></LaunchAction>
</Scheme>''')
PY
plutil -lint Probe.xcodeproj/project.pbxproj
xcodebuild -list -project Probe.xcodeproj
status=0
xcodebuild test -project Probe.xcodeproj -scheme Probe -derivedDataPath "$probe/dd" -destination 'platform=macOS' -parallel-testing-enabled NO -maximum-test-execution-time-allowance 280 -test-timeouts-enabled YES > "$probe/xcode.log" 2>&1 || status=$?
if (( status )); then head -n 16 "$probe/xcode.log" | cut -c1-300; fi
grep -Ei 'error:|crashed|assertion failure|exception|test case|verification|PROBE_STAGE|executed [0-9]+ test|TEST (SUCCEEDED|FAILED)|accessibility permission|unable to launch|failed to start|testing failed' "$probe/xcode.log" | cut -c1-360 | tail -n 55 || true
if (( status )); then exit "$status"; fi
grep -F 'PROBE_STAGE control passed' "$probe/xcode.log"
grep -F 'PROBE_STAGE Command-Q and original PID exit confirmed' "$probe/xcode.log"
grep -F 'PROBE_STAGE terminal and Git passed' "$probe/xcode.log"
[[ $(git -C "$fixture" status --porcelain) == ' M fixture.txt' ]]
