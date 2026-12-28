# Capture only this fresh test process, never the desktop.
param([System.Diagnostics.Process]$Application)
$ErrorActionPreference = 'Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows' -or
    $env:QA_CAPTURE -ne 'true' -or $Application.ProcessName -ne 'venky') { throw 'Requires the hosted QA app' }
$Application.Refresh()
Write-Output "Process CPU seconds $($Application.CPU) RSS KiB $([math]::Round($Application.WorkingSet64 / 1024))"
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32.SafeHandles;
public static class VenkyWindow {
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern SafeFileHandle CreateFile(string path, uint access, uint share, IntPtr security, uint disposition, uint flags, IntPtr template);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern uint GetFinalPathNameByHandle(SafeFileHandle handle, StringBuilder path, uint capacity, uint flags);
    public static string CanonicalDirectory(string directory) {
        using (var handle = CreateFile(directory, 0, 7, IntPtr.Zero, 3, 0x02000000, IntPtr.Zero)) {
            if (handle.IsInvalid) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            var path = new StringBuilder(32768);
            var length = GetFinalPathNameByHandle(handle, path, (uint)path.Capacity, 0);
            if (length == 0 || length >= path.Capacity) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            return path.ToString();
        }
    }
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint processId);
    public static uint ForegroundProcess() {
        GetWindowThreadProcessId(GetForegroundWindow(), out uint processId);
        return processId;
    }
    [StructLayout(LayoutKind.Sequential)]
    public struct Rect { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")]
    public static extern bool GetWindowRect(IntPtr hwnd, out Rect rect);
    [DllImport("user32.dll")]
    public static extern bool PrintWindow(IntPtr hwnd, IntPtr hdc, uint flags);
}
'@
$hwnd = $Application.MainWindowHandle
$rect = [VenkyWindow+Rect]::new()
if ($hwnd -eq 0 -or ![VenkyWindow]::GetWindowRect($hwnd,[ref]$rect)) { throw 'Window unavailable' }
$width = $rect.Right - $rect.Left
$height = $rect.Bottom - $rect.Top
if ($width -lt 320 -or $height -lt 320 -or $width * $height -gt 12000000) { throw 'Unexpected app bounds' }
$image = [Drawing.Bitmap]::new($width,$height,[Drawing.Imaging.PixelFormat]::Format24bppRgb)
try {
    $graphics = [Drawing.Graphics]::FromImage($image)
    try {
        $dc = $graphics.GetHdc()
        try {
            if (![VenkyWindow]::PrintWindow($hwnd,$dc,2)) { throw 'Window capture unavailable' }
        } finally { $graphics.ReleaseHdc($dc) }
    } finally { $graphics.Dispose() }
    $dir = New-Item -ItemType Directory -Path (Join-Path $env:GITHUB_WORKSPACE 'qa-images') -Force
    $image.Save((Join-Path $dir.FullName "windows-$env:EXPECTED_ARCH.png"), [Drawing.Imaging.ImageFormat]::Png)
    Write-Output "Application capture $width x $height"
} finally { $image.Dispose() }

if ($env:QA_INTERACT -eq 'true' -and !$env:QA_WEBVIEW_PORT) {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.Application]::DoEvents()
    if (![Environment]::UserInteractive -or $Application.SessionId -eq 0 -or $Application.SessionId -ne [Diagnostics.Process]::GetCurrentProcess().SessionId) { throw 'No interactive test session. No input sent.' }
    if ($env:QA_WINDOWS_KEYBOARD_ARM -ne 'true' -or $env:EXPECTED_ARCH -ne 'arm64') { throw 'ARM64 QA lane only' }
    function Confirm-TestDesktop {
        $Application.Refresh()
        if ($Application.HasExited -or !$Application.Responding -or $Application.MainWindowHandle -ne $hwnd -or
            ![ArmDesktop]::DesktopReady($hwnd, $Application.Id, $false)) {
            throw 'Hosted app has no active input desktop. No further input sent.'
        }
    }
    function Confirm-KeyboardOwner {
        Confirm-TestDesktop
        if ([VenkyWindow]::ForegroundProcess() -ne $Application.Id -or [VenkyWindow]::GetForegroundWindow() -ne $hwnd -or
            ![ArmDesktop]::OwnsQueue($hwnd, $Application.Id, $false)) {
            [void][ArmDesktop]::OwnsQueue($hwnd, $Application.Id, $true)
            throw 'App does not own both foreground and keyboard focus. No further input sent.'
        }
    }
    Write-Output "ARM64 desktop preflight. App session=$($Application.SessionId), probe session=$([Diagnostics.Process]::GetCurrentProcess().SessionId)"
    [void][ArmDesktop]::OwnsQueue($hwnd, $Application.Id, $true)
    if (![ArmDesktop]::DesktopReady($hwnd, $Application.Id, $true)) {
        throw 'Hosted input desktop unavailable. No activation attempted or keyboard input sent.'
    }
    if ([VenkyWindow]::GetForegroundWindow() -ne $hwnd) {
        Confirm-TestDesktop
        $granted = [VenkyWindow]::SetForegroundWindow($hwnd)
        Write-Output "SetForegroundWindow granted=$granted"
        Start-Sleep -Milliseconds 750
    }
    if (![ArmDesktop]::OwnsQueue($hwnd, $Application.Id, $false)) {
        Confirm-TestDesktop
        $request = Start-Job -ArgumentList ([long]$hwnd),$Application.Id -ScriptBlock {
            param([long]$Window,[int]$OwnerId)
            $ErrorActionPreference = 'Stop'
            Add-Type -AssemblyName UIAutomationClient
            Add-Type -AssemblyName UIAutomationTypes
            $root = [Windows.Automation.AutomationElement]::FromHandle([IntPtr]$Window)
            if ($root.Current.ProcessId -ne $OwnerId) { throw 'Wrong root owner' }
            $condition = [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty, 'Open project')
            $control = $root.FindFirst([Windows.Automation.TreeScope]::Descendants,$condition)
            if (!$control -or !$control.Current.IsEnabled -or !$control.Current.IsKeyboardFocusable -or $control.Current.IsOffscreen) { return $false }
            $control.SetFocus()
            for ($i=0; $i -lt 12; $i++) {
                Start-Sleep -Milliseconds 250
                if ($control.Current.HasKeyboardFocus) { return $true }
            }
            return $false
        }
        try {
            if (!(Wait-Job -Job $request -Timeout 10)) { Stop-Job -Job $request; throw 'Focus request timed out. No keys sent.' }
            $got = Receive-Job -Job $request
            Write-Output "Owned control focus confirmed: $got"
            [void][ArmDesktop]::OwnsQueue($hwnd, $Application.Id, $true)
            if (!$got) {throw 'Focus unavailable on owned control. No input sent.'}
        } finally { Remove-Job -Job $request -Force }
    }
    # Cloud-only: target the visible button in the app, never another window.
    Add-Type -AssemblyName UIAutomationClient
    Add-Type -AssemblyName UIAutomationTypes
    function Find-VenkyElement([string]$Name) {
        Confirm-TestDesktop
        $root = [Windows.Automation.AutomationElement]::FromHandle($hwnd)
        if ($root.Current.ProcessId -ne $Application.Id) { throw 'App ownership changed' }
        $match = [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty,$Name)
        $item = $root.FindFirst([Windows.Automation.TreeScope]::Descendants,$match)
        if ($item -and !$item.Current.IsOffscreen -and $item.Current.IsEnabled) {return $item}
        return $null
    }
    function Confirm-VenkyLandmark([string]$Name) {
        for ($i=0;$i -lt 20;$i++) {
            Confirm-KeyboardOwner
            if ($null -ne (Find-VenkyElement $Name)) {Write-Output "Confirmed $Name";return}
            Start-Sleep -Milliseconds 300
        }
        throw "Expected app control missing: $Name"
    }
    $clicked=$false
    if (![ArmDesktop]::OwnsQueue($hwnd,$Application.Id,$false)) {
        Confirm-TestDesktop
        $item=Find-VenkyElement 'Open a project'
        if (!$item -or $item.Current.ControlType -ne [Windows.Automation.ControlType]::Button) {throw 'No usable Open a project button'}
        $bounds=$item.Current.BoundingRectangle
        if ($bounds.IsEmpty -or $bounds.Width -lt 10 -or $bounds.Height -lt 10) {throw 'Button has no usable geometry'}
        $x=[int]($bounds.Left+$bounds.Width/2)
        $y=[int]($bounds.Top+$bounds.Height/2)
        Confirm-TestDesktop
        $clicked=[ArmDesktop]::ClickVisibleControl($hwnd,$Application.Id,$x,$y)
        Write-Output "Visible button click delivered=$clicked"
        if (!$clicked) {throw 'Button center not available to owned app. No keys sent.'}
        Start-Sleep -Seconds 1
    }
    # UI Automation focus is a separate condition from actual keyboard ownership.
    $stable = 0
    for ($i=0; $i -lt 15; $i++) {
        if ([ArmDesktop]::OwnsQueue($hwnd, $Application.Id, $false)) { $stable++ } else { $stable=0 }
        if ($stable -ge 3) { break }
        Start-Sleep -Milliseconds 200
    }
    [void][ArmDesktop]::DesktopReady($hwnd, $Application.Id, $true)
    [void][ArmDesktop]::OwnsQueue($hwnd, $Application.Id, $true)
    if ($stable -lt 3) {
        # Still fail the foreground test. Independently verify accessible controls in this process only.
        Confirm-TestDesktop
        $fixture = Join-Path $env:RUNNER_TEMP ('OrbitFixture'+[guid]::NewGuid().ToString('N').Substring(0,8))
        New-Item -ItemType Directory -Path $fixture | Out-Null
        Set-Content -LiteralPath (Join-Path $fixture 'fixture.txt') -Value baseline
        git -C $fixture init --quiet
        git -C $fixture add fixture.txt
        git -C $fixture -c user.name=Fixture -c user.email=qa@example.invalid commit --quiet -m baseline
        if ($LASTEXITCODE -ne 0) { throw 'Unusable temporary Git project' }
        $controlJob = Start-Job -FilePath "$PSScriptRoot/arm-controls.ps1" -ArgumentList ([long]$hwnd),$Application.Id,$fixture
        try {
            if (!(Wait-Job -Job $controlJob -Timeout 100)) { Stop-Job -Job $controlJob; throw 'UIA controls timed out' }
            Receive-Job -Job $controlJob -ErrorAction Continue
        } finally { Remove-Job -Job $controlJob -Force }
        [void][ArmDesktop]::OwnsQueue($hwnd, $Application.Id, $true)
        throw 'Owned foreground keyboard focus did not stabilize. No keys sent.'
    }
    $Application.Refresh()
    if ($Application.HasExited -or !$Application.Responding -or $Application.MainWindowHandle -ne $hwnd -or [VenkyWindow]::ForegroundProcess() -ne $Application.Id) { throw 'Foreground PID mismatch. No input sent.' }
    if ([VenkyWindow]::GetForegroundWindow() -ne $hwnd) {
        $session = [Diagnostics.Process]::GetCurrentProcess().SessionId
        Write-Output "::warning::Focus unavailable. App session $($Application.SessionId), probe session $session, foreground PID $([VenkyWindow]::ForegroundProcess()). No keyboard input sent."
        if ($env:QA_WINDOWS_WORKSPACE -eq 'true') { throw 'Interactive Windows workspace checks require foreground focus' }
        return
    }
    Write-Output "Owned window has foreground keyboard focus (PID $($Application.Id))"
    if ($clicked) {
        Confirm-VenkyLandmark 'Project folder'
        Confirm-KeyboardOwner
        [System.Windows.Forms.SendKeys]::SendWait('{ESC}')
        Start-Sleep -Milliseconds 750
        Confirm-VenkyLandmark 'Choose a project'
    }
    Confirm-KeyboardOwner
    [System.Windows.Forms.SendKeys]::SendWait('^,')
    Start-Sleep -Seconds 3
    if ($Application.HasExited -or !$Application.Responding) { throw 'Unresponsive after shortcut' }
    Confirm-VenkyLandmark 'Back to the workspace'
    Confirm-VenkyLandmark 'General'
    $second = [Drawing.Bitmap]::new($width,$height,[Drawing.Imaging.PixelFormat]::Format24bppRgb)
    try {
        $graphics = [Drawing.Graphics]::FromImage($second)
        try {
            $dc = $graphics.GetHdc()
            try {
                if (![VenkyWindow]::PrintWindow($hwnd,$dc,2)) { throw 'Second capture unavailable' }
            } finally { $graphics.ReleaseHdc($dc) }
        } finally { $graphics.Dispose() }
        $second.Save((Join-Path $dir.FullName "windows-$env:EXPECTED_ARCH-settings.png"), [Drawing.Imaging.ImageFormat]::Png)
    } finally { $second.Dispose() }
}

if ($env:QA_WINDOWS_WORKSPACE -eq 'true') {
    $fixture = Join-Path $env:RUNNER_TEMP ('Orbit fixture ' + [guid]::NewGuid().ToString('N').Substring(0,8))
    New-Item -ItemType Directory -Path $fixture | Out-Null
    Set-Content -LiteralPath (Join-Path $fixture 'fixture.txt') -Value baseline
    git -C $fixture init --quiet
    git -C $fixture add fixture.txt
    git -C $fixture -c user.name=Fixture -c user.email=qa@example.invalid commit --quiet -m baseline
    if ($LASTEXITCODE -ne 0) { throw 'Could not initialize temporary project' }

    function Send-VerifiedAppKeys([string]$Keys) {
        if ($Application.HasExited -or !$Application.Responding -or [VenkyWindow]::ForegroundProcess() -ne $Application.Id -or [VenkyWindow]::GetForegroundWindow() -ne $hwnd) {
            throw 'App lost focus before input'
        }
        Confirm-KeyboardOwner
        [System.Windows.Forms.SendKeys]::SendWait($Keys)
    }
    function ConvertTo-SendKeysLiteral([string]$Value) {
        return [regex]::Replace($Value, '[\+\^%~(){}\[\]]', { param($match) '{' + $match.Value + '}' })
    }
    function Get-AppShellIds {
        $processes = @(Get-CimInstance -ClassName Win32_Process)
        $known = [Collections.Generic.HashSet[uint32]]::new()
        [void]$known.Add([uint32]$Application.Id)
        do {
            $oldCount = $known.Count
            foreach ($item in $processes) {
                if ($known.Contains([uint32]$item.ParentProcessId)) { [void]$known.Add([uint32]$item.ProcessId) }
            }
        } while ($known.Count -gt $oldCount)
        $processes | Where-Object {
            $known.Contains([uint32]$_.ProcessId) -and $_.Name -in 'pwsh.exe','powershell.exe','cmd.exe'
        } | Select-Object -ExpandProperty ProcessId
    }
    if ($env:QA_WEBVIEW_PORT) {
        $before = @(Get-AppShellIds)
        $port = [int]$env:QA_WEBVIEW_PORT
        $processes = @(Get-CimInstance Win32_Process)
        $webviews = @($processes | Where-Object {
            $_.Name -eq 'msedgewebview2.exe' -and $_.CommandLine -match ('--remote-debugging-port=' + $port + '(?!\d)')
        })
        Write-Output "WebView2 processes carrying the requested debug port: $($webviews.Count)"
        Write-Output "Foreground PID $([VenkyWindow]::ForegroundProcess()); app session $($Application.SessionId); runner session $([Diagnostics.Process]::GetCurrentProcess().SessionId)"
        # Inspect only this application's accessibility tree. A hosted machine may
        # provide a responsive HWND while denying global input focus.
        $uia = Start-Job -ArgumentList ([long]$hwnd) -ScriptBlock {
            param([long]$Window)
            Add-Type -AssemblyName UIAutomationClient
            Add-Type -AssemblyName UIAutomationTypes
            $root = [Windows.Automation.AutomationElement]::FromHandle([IntPtr]$Window)
            $condition = [Windows.Automation.PropertyCondition]::new(
                [Windows.Automation.AutomationElement]::NameProperty, 'Open project')
            $control = $root.FindFirst([Windows.Automation.TreeScope]::Descendants, $condition)
            if ($control) {
                $pattern = $null
                $invokable = $control.TryGetCurrentPattern([Windows.Automation.InvokePattern]::Pattern, [ref]$pattern)
                Write-Output "UI Automation Open project control found; InvokePattern=$invokable"
            } else {
                Write-Output 'UI Automation Open project control absent from the owned window'
            }
        }
        try {
            if (Wait-Job -Job $uia -Timeout 10) { Receive-Job -Job $uia -ErrorAction Continue }
            else { Stop-Job -Job $uia; Write-Output 'UI Automation probe timed out' }
        } finally { Remove-Job -Job $uia -Force }
        # netstat provides an independent listener check on images where the
        # PowerShell networking provider does not report WebView2 reliably.
        $endpoint = $null
        for ($attempt = 0; $attempt -lt 20; $attempt++) {
            $listeners = @(netstat -ano -p TCP | Where-Object { $_ -match ('^\s*TCP\s+\S+:' + $port + '\s+\S+\s+LISTENING\s+\d+\s*$') })
            if ($listeners.Count) {
                $listeners | ForEach-Object { Write-Output ("DevTools listener: " + $_.Trim()) }
                if (@($listeners | Where-Object { $_ -notmatch ('^\s*TCP\s+(127\.0\.0\.1|\[::1\]):' + $port + '\s') }).Count) {
                    throw 'The QA DevTools endpoint is not restricted to loopback'
                }
                try { $endpoint = Invoke-RestMethod -Uri "http://127.0.0.1:$port/json/version" -TimeoutSec 2 } catch { }
                if ($endpoint -and $endpoint.webSocketDebuggerUrl) { break }
            }
            Start-Sleep -Seconds 1
        }
        if (!$endpoint -or !$endpoint.webSocketDebuggerUrl) {
            throw 'The installed WebView2 process did not expose a usable loopback DevTools endpoint'
        }
        Write-Output "Native WebView2 DevTools version: $($endpoint.Browser)"
        node scripts/qa/windows-webview.mjs $fixture
        if ($LASTEXITCODE -ne 0) { throw 'Native WebView2 interaction failed' }
        if (!@(Get-AppShellIds | Where-Object { $_ -notin $before }).Count) {
            throw 'No new application terminal process observed'
        }
        Write-Output 'Native workspace, terminal command, file write and Git status verified by the hosted WebView2 probe'
        return
    }
    Send-VerifiedAppKeys '{ESC}'
    Confirm-VenkyLandmark 'Choose a project'
    Send-VerifiedAppKeys '^k'
    Confirm-VenkyLandmark 'Go to anything'
    Start-Sleep -Seconds 1
    Send-VerifiedAppKeys 'Open project{ENTER}'
    Confirm-VenkyLandmark 'Project folder'
    Start-Sleep -Seconds 1
    Confirm-KeyboardOwner
    Set-Clipboard -Value $fixture
    Send-VerifiedAppKeys '^v'
    Send-VerifiedAppKeys '{ENTER}'
    Start-Sleep -Seconds 4
    $before = @(Get-AppShellIds)
    Confirm-VenkyLandmark 'No task selected'
    Send-VerifiedAppKeys '^j'
    $created = $false
    for ($attempt = 0; $attempt -lt 10; $attempt++) {
        Start-Sleep -Seconds 1
        if (@(Get-AppShellIds | Where-Object { $_ -notin $before }).Count) { $created = $true; break }
    }
    if (!$created) { throw 'No new application terminal process observed' }
    Start-Sleep -Seconds 2
    $marker = Join-Path $fixture '.git/qa-cwd'
    $result = Join-Path $fixture '.git/qa-result'
    function Send-ShellCommand([string]$Command) {
        # Send complete logical chunks so a software renderer can catch up.
        for ($offset = 0; $offset -lt $Command.Length; $offset += 16) {
            $length = [Math]::Min(16, $Command.Length - $offset)
            Send-VerifiedAppKeys (ConvertTo-SendKeysLiteral $Command.Substring($offset,$length))
            Start-Sleep -Milliseconds 120
        }
        Send-VerifiedAppKeys '{ENTER}'
    }
    $readCwd = 'Set-Content -LiteralPath "' + $marker + '" (Get-Location).ProviderPath'
    Send-ShellCommand $readCwd
    for ($attempt = 0; $attempt -lt 10 -and !(Test-Path -LiteralPath $marker); $attempt++) { Start-Sleep -Seconds 1 }
    if (!(Test-Path -LiteralPath $marker)) { throw 'The shell did not record its working directory' }
    $observed = (Get-Content -LiteralPath $marker -Raw).Trim()
    $expectedLocation = [VenkyWindow]::CanonicalDirectory($fixture)
    if (![IO.Directory]::Exists($observed) -or [VenkyWindow]::CanonicalDirectory($observed) -ine $expectedLocation) {
        $kind = if ($observed -ieq $env:USERPROFILE) { 'home' } elseif ($observed -like ($env:SystemRoot + '\*')) { 'system' }
            elseif ((Split-Path -Leaf $observed) -eq 'VENKY installation test') { 'installation' } else { 'other' }
        throw "Terminal used a different folder ($kind): expected '$expectedLocation', received '$observed'"
    }
    Send-ShellCommand 'Add-Content fixture.txt native'
    Send-ShellCommand 'git status --porcelain > .git/qa-result'
    for ($attempt = 0; $attempt -lt 10 -and !(Test-Path -LiteralPath $result); $attempt++) { Start-Sleep -Seconds 1 }
    if (!(Test-Path -LiteralPath $result) -or (Get-Content -LiteralPath $result -Raw).TrimEnd() -cne ' M fixture.txt' -or
        'native' -cnotin @(Get-Content -LiteralPath (Join-Path $fixture 'fixture.txt'))) {
        throw 'The terminal opened in the expected folder, but the tracked edit was unverified'
    }
    Write-Output 'Native workspace, terminal command, file write and Git status verified by foreground keyboard input'
}
