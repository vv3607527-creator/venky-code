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
$allowUnsigned = ($env:VENKY_ALLOW_UNSIGNED -eq 'true')
function Write-AuthenticodeSummary([string]$Label, [string]$Path) {
    $status = (Get-AuthenticodeSignature -LiteralPath $Path).Status.ToString()
    $state = if ($status -eq 'Valid') { 'Signed' } elseif ($status -eq 'NotSigned') { 'NotSigned (preview / unsigned)' } else { "$status (unverified)" }
    Write-Output "$Label Authenticode status: $state"
    if ($env:GITHUB_STEP_SUMMARY) {
        Add-Content -LiteralPath $env:GITHUB_STEP_SUMMARY -Value "Windows $arch $Label Authenticode=$status ($state)"
    }
    if ($status -ne 'Valid') {
        if ($allowUnsigned) {
            Write-Output "::warning::Windows $arch $Label is $status (preview mode enabled)."
        } else {
            Write-Output "::error::Windows $arch $Label Authenticode status is $status. Production builds must be signed with WINDOWS_CERT_PFX and WINDOWS_CERT_PASSWORD (or pass VENKY_ALLOW_UNSIGNED=true for an explicit preview build)."
            throw "Windows $arch $Label failed Authenticode verification: $status"
        }
    }
}
Write-AuthenticodeSummary -Label 'installer' -Path $installer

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
Write-AuthenticodeSummary -Label 'executable' -Path $exe
Write-Output "Clean install verified. Native executable $exe"
$app = Start-Process -FilePath $exe -PassThru
try {
    foreach ($delay in 10,20) {
        Start-Sleep -Seconds $delay
        $app.Refresh()
        if ($app.HasExited -or $app.MainWindowHandle -eq 0 -or !$app.Responding) {
            throw 'No responsive main window'
        }
        Write-Output "PID $($app.Id) main window $($app.MainWindowHandle) responding"
        if ($env:QA_WINDOWS_KEYBOARD_ARM -eq 'true') {
            [void][ArmDesktop]::DesktopReady($app.MainWindowHandle, $app.Id, $true)
            [void][ArmDesktop]::OwnsQueue($app.MainWindowHandle, $app.Id, $true)
        }
    }
    if ($env:QA_CAPTURE -eq 'true') { & "$PSScriptRoot/../qa/window.ps1" -Application $app }
} finally {
    if (!$app.HasExited) { $app.Kill($true); $app.WaitForExit(10000) | Out-Null }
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
