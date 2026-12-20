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
public static class VenkyWindow {
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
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

if ($env:QA_INTERACT -eq 'true') {
    [VenkyWindow]::SetForegroundWindow($hwnd) | Out-Null
    Start-Sleep -Seconds 1
    if ([VenkyWindow]::GetForegroundWindow() -ne $hwnd) {
        Write-Output '::warning::Focus unavailable. No keyboard input sent.'
        if ($env:QA_WINDOWS_WORKSPACE -eq 'true') { throw 'Interactive Windows workspace checks require foreground focus' }
        return
    }
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.SendKeys]::SendWait('^,')
    Start-Sleep -Seconds 3
    if ($Application.HasExited -or !$Application.Responding) { throw 'Unresponsive after shortcut' }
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
    $fixture = Join-Path $env:RUNNER_TEMP ('OrbitFixture' + [guid]::NewGuid().ToString('N').Substring(0,8))
    New-Item -ItemType Directory -Path $fixture | Out-Null
    Set-Content -LiteralPath (Join-Path $fixture 'fixture.txt') -Value baseline
    git -C $fixture init --quiet
    git -C $fixture add fixture.txt
    git -C $fixture -c user.name=Fixture -c user.email=qa@example.invalid commit --quiet -m baseline
    if ($LASTEXITCODE -ne 0) { throw 'Could not initialize temporary project' }

    function Send-VerifiedAppKeys([string]$Keys) {
        if ($Application.HasExited -or !$Application.Responding -or [VenkyWindow]::GetForegroundWindow() -ne $hwnd) {
            throw 'App lost focus before input'
        }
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
    # Use an inline PowerShell command. Default execution policy may reject .ps1 files.
    $fixtureLiteral = $fixture.Replace("'", "''")
    $script = @"
`$ErrorActionPreference = 'Stop'
`$fixturePath = '$fixtureLiteral'
`$marker = Join-Path `$fixturePath '.git/qa-started'
`$observed = (Get-Location).ProviderPath
`$observedLocation = `$observed.Replace('\\?\','').Replace('/', '\').TrimEnd('\')
`$expectedLocation = `$fixturePath.Replace('\\?\','').Replace('/', '\').TrimEnd('\')
`$observedKind = 'other'
if (`$observedLocation -ieq `$expectedLocation) { `$observedKind = 'correct-directory' }
elseif (`$observedLocation -ieq `$env:USERPROFILE) { `$observedKind = 'home' }
elseif (`$observedLocation -like (`$env:SystemRoot + '\*')) { `$observedKind = 'system' }
elseif ((Split-Path -Leaf `$observedLocation) -like 'OrbitFixture*') { `$observedKind = 'other-fixture' }
elseif ((Split-Path -Leaf `$observedLocation) -eq 'VENKY installation test') { `$observedKind = 'installation' }
Set-Content -LiteralPath `$marker -Value `$observedKind
if (`$observedKind -ne 'correct-directory') { exit 1 }
Add-Content -LiteralPath (Join-Path `$fixturePath 'fixture.txt') -Value native
git status --porcelain | Set-Content -LiteralPath (Join-Path `$fixturePath '.git/qa-result')
"@
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($script))
    Send-VerifiedAppKeys '{ESC}'
    Send-VerifiedAppKeys '^k'
    Start-Sleep -Seconds 1
    Send-VerifiedAppKeys 'Open project{ENTER}'
    Start-Sleep -Seconds 1
    Send-VerifiedAppKeys ((ConvertTo-SendKeysLiteral $fixture) + '{ENTER}')
    Start-Sleep -Seconds 4
    $before = @(Get-AppShellIds)
    Send-VerifiedAppKeys '^j'
    $created = $false
    for ($attempt = 0; $attempt -lt 10; $attempt++) {
        Start-Sleep -Seconds 1
        if (@(Get-AppShellIds | Where-Object { $_ -notin $before }).Count) { $created = $true; break }
    }
    if (!$created) { throw 'No new application terminal process observed' }
    Start-Sleep -Seconds 2
    $command = 'powershell.exe -NoLogo -NoProfile -NonInteractive -EncodedCommand ' + $encoded
    Send-VerifiedAppKeys ((ConvertTo-SendKeysLiteral $command) + '{ENTER}')
    $result = Join-Path $fixture '.git/qa-result'
    for ($attempt = 0; $attempt -lt 12 -and !(Test-Path -LiteralPath $result); $attempt++) { Start-Sleep -Seconds 1 }
    if (!(Test-Path -LiteralPath $result) -or (Get-Content -LiteralPath $result -Raw).TrimEnd() -cne ' M fixture.txt' -or
        'native' -cnotin @(Get-Content -LiteralPath (Join-Path $fixture 'fixture.txt'))) {
        $marker = Join-Path $fixture '.git/qa-started'
        if (!(Test-Path -LiteralPath $marker)) { throw 'The shell did not start the inline command' }
        $observedKind = (Get-Content -LiteralPath $marker -Raw).Trim()
        if ($observedKind -ne 'correct-directory') { throw "Terminal used a different folder ($observedKind)" }
        throw 'The command started in the expected folder but the tracked edit was unverified'
    }
    Write-Output 'Native workspace, terminal command, file write and Git status verified'
}
