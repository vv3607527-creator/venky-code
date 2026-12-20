# Run only in a new hosted VM. Test the final NSIS asset, including its uninstaller.
$ErrorActionPreference = 'Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows') {
    throw 'Requires a disposable hosted Windows runner.'
}
$arch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString().ToLowerInvariant()
if ($arch -notin 'x64','arm64' -or $arch -ne $env:EXPECTED_ARCH) { throw "Unexpected OS architecture $arch" }
$asset = "VENKY-Windows-$arch-setup.exe"
$installer = (Resolve-Path -LiteralPath "assets/$asset").Path
$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $installer).Hash.ToLowerInvariant()
if ((Get-Content -LiteralPath "$installer.sha256" -Raw).Trim() -cne "$hash  $asset") { throw 'Checksum mismatch' }
Write-Output "Testing $asset SHA256 $hash on $arch"

function Get-VenkyRegistration {
    Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKCU:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue |
        Where-Object { $_.DisplayName -eq 'VENKY Code' }
}
function Invoke-Setup([string]$File, [string]$Arguments) {
    $process = Start-Process -FilePath $File -ArgumentList $Arguments -PassThru
    if (-not $process.WaitForExit(180000)) {
        if (!$process.HasExited) { $process.Kill($true); $process.WaitForExit(10000) | Out-Null }
        throw "Setup timed out: $File"
    }
    if ($process.ExitCode -ne 0) { throw "Setup failed with exit $($process.ExitCode): $File" }
}

$dir = Join-Path $env:RUNNER_TEMP 'VENKY installation test'
$exe = Join-Path $dir 'venky.exe'
$remove = Join-Path $dir 'uninstall.exe'
if ((Test-Path -LiteralPath $dir) -or (Get-VenkyRegistration) -or (Get-Process -Name venky -ErrorAction SilentlyContinue)) {
    throw 'Expected a clean machine'
}
# NSIS requires the final /D path to be unquoted, even with spaces.
Invoke-Setup $installer "/S /D=$dir"
if (!(Test-Path -LiteralPath $remove) -or !(Get-VenkyRegistration)) { throw 'Missing uninstaller or registration' }
$bytes = [IO.File]::ReadAllBytes($exe)
$machine = [BitConverter]::ToUInt16($bytes, [BitConverter]::ToInt32($bytes, 60) + 4)
if ($machine -ne @{ x64 = 0x8664; arm64 = 0xaa64 }[$arch]) { throw 'Wrong installed PE architecture' }
Write-Output "Clean install verified. Native executable $exe"
# Only the hosted ARM64 interaction probe uses WebView2's loopback DevTools endpoint.
# Restore the launch environment immediately. Shipping binaries and user settings are untouched.
$previousArgs = $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS
$debugPolicy = $null
if ($env:QA_WINDOWS_WORKSPACE -eq 'true' -and $arch -eq 'arm64') {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start()
    $env:QA_WEBVIEW_PORT = [string]$listener.LocalEndpoint.Port
    $listener.Stop()
    $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = "--remote-debugging-address=127.0.0.1 --remote-debugging-port=$env:QA_WEBVIEW_PORT"
    # WebView2 also supports an app-specific policy, useful when the hosted
    # runner's WebView2 broker does not inherit the process environment.
    $debugPolicy = 'HKCU:\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments'
    New-Item -Path $debugPolicy -Force | Out-Null
    if (Get-ItemProperty -Path $debugPolicy -Name 'venky.exe' -ErrorAction SilentlyContinue) {
        throw 'Unexpected preexisting WebView2 policy for the synthetic QA application'
    }
    New-ItemProperty -Path $debugPolicy -Name 'venky.exe' -Value $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS -PropertyType String | Out-Null
}
$app = $null
try {
    $app = Start-Process -FilePath $exe -PassThru
    $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = $previousArgs
    foreach ($delay in 10,20) {
        Start-Sleep -Seconds $delay
        $app.Refresh()
        if ($app.HasExited -or $app.MainWindowHandle -eq 0 -or !$app.Responding) {
            throw 'No responsive main window'
        }
        Write-Output "PID $($app.Id) main window $($app.MainWindowHandle) responding"
    }
    if ($env:QA_CAPTURE -eq 'true') { & "$PSScriptRoot/../qa/window.ps1" -Application $app }
} finally {
    $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = $previousArgs
    if ($app -and !$app.HasExited) { $app.Kill($true); $app.WaitForExit(10000) | Out-Null }
    if ($debugPolicy) { Remove-ItemProperty -Path $debugPolicy -Name 'venky.exe' -ErrorAction Stop }
    Invoke-Setup $remove '/S'
    # NSIS may relaunch from TEMP so its own executable can be removed.
    for ($i = 0; $i -lt 60; $i++) {
        if (!(Test-Path -LiteralPath $exe) -and !(Test-Path -LiteralPath $remove) -and !(Get-VenkyRegistration)) {
            Write-Output 'Uninstall verified. Application, uninstaller and registration removed.'
            break
        }
        Start-Sleep -Seconds 1
    }
    if ($i -eq 60) { throw 'Uninstall left an executable or registration' }
}
