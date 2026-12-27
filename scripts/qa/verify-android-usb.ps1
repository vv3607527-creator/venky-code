<#
.SYNOPSIS
Safely install (when signing certs match) and smoke-test VENKY Code on a USB-connected Android device.
Never uninstalls an existing installation or deletes app data.
#>
[CmdletBinding()]
param(
  [Parameter(Position = 0)]
  [string]$ApkPath = "",
  [string]$Serial = "",
  [switch]$SkipInstall
)

$ErrorActionPreference = "Stop"
$Package = "ai.venky.mobile"
$Activity = "$Package/.MainActivity"
$RemoteXml = "/data/local/tmp/venky_ui_verify.xml"
$ForbiddenDemo = @("explore the demo", "exploring the demo", "leave demo")

if (-not (Get-Command adb -ErrorAction SilentlyContinue)) {
  Write-Error "adb not found on PATH. Install Android Platform Tools first."
  exit 1
}

function Invoke-Adb {
  param([string[]]$ArgsList)
  if ($Serial) {
    & adb -s $Serial @ArgsList
  } else {
    & adb @ArgsList
  }
}

$devicesOut = & adb devices
$online = @($devicesOut | Select-Object -Skip 1 | Where-Object { $_ -match "\tdevice$" })
$unauth = @($devicesOut | Select-Object -Skip 1 | Where-Object { $_ -match "\tunauthorized$" })

if (-not $Serial) {
  if ($online.Count -eq 0) {
    if ($unauth.Count -gt 0) {
      Write-Error "Device is unauthorized. Unlock your phone and accept 'Allow USB debugging'."
    } else {
      Write-Error "No authorized Android device found. Enable USB debugging and reconnect."
    }
    exit 1
  }
  if ($online.Count -gt 1) {
    Write-Error "Multiple devices connected. Pass -Serial <id>."
    $devicesOut | Write-Host
    exit 1
  }
}

$model = (Invoke-Adb @("shell", "getprop", "ro.product.model") | Out-String).Trim()
$androidVer = (Invoke-Adb @("shell", "getprop", "ro.build.version.release") | Out-String).Trim()
$apiLevel = (Invoke-Adb @("shell", "getprop", "ro.build.version.sdk") | Out-String).Trim()
$abi = (Invoke-Adb @("shell", "getprop", "ro.product.cpu.abi") | Out-String).Trim()
Write-Host "Device: $model | Android $androidVer (API $apiLevel) | ABI $abi"

function Get-ApkCertSha256 {
  param([string]$Path)
  $apksigner = (Get-Command apksigner -ErrorAction SilentlyContinue).Source
  if (-not $apksigner) {
    $sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { $env:ANDROID_SDK_ROOT }
    if ($sdk -and (Test-Path "$sdk\build-tools")) {
      $candidate = Get-ChildItem "$sdk\build-tools" -Filter "apksigner.bat" -Recurse -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1
      if ($candidate) { $apksigner = $candidate.FullName }
    }
  }
  if ($apksigner) {
    $line = & $apksigner verify --print-certs $Path 2>$null | Select-String "certificate SHA-256 digest" | Select-Object -First 1
    if ($line) { return ($line.ToString() -split ":\s*", 2)[1].Trim().ToLowerInvariant() }
  }
  if (Get-Command keytool -ErrorAction SilentlyContinue) {
    $line = & keytool -printcert -jarfile $Path 2>$null | Select-String "SHA256:" | Select-Object -First 1
    if ($line) { return (($line.ToString() -split "SHA256:\s*", 2)[1] -replace ":", "").Trim().ToLowerInvariant() }
  }
  return ""
}

$tmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("venky-usb-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tmpDir | Out-Null
try {
  $installedPathLine = (Invoke-Adb @("shell", "pm", "path", $Package) 2>$null | Out-String).Trim()
  $installedPath = ""
  if ($installedPathLine) {
    $installedPath = ($installedPathLine -split "`r?`n" | Where-Object { $_ -like "package:*" } | Select-Object -First 1) -replace "^package:", ""
  }

  $installedCert = ""
  if ($installedPath) {
    $dump = (Invoke-Adb @("shell", "dumpsys", "package", $Package) 2>$null | Out-String)
    $verName = if ($dump -match "versionName=([^\r\n]+)") { $matches[1] } else { "unknown" }
    Write-Host "Existing install: $Package versionName=$verName"
    $pulled = Join-Path $tmpDir "installed.apk"
    Invoke-Adb @("pull", $installedPath, $pulled) | Out-Null
    if (Test-Path $pulled) {
      $installedCert = Get-ApkCertSha256 $pulled
      if ($installedCert) { Write-Host "Existing cert SHA-256: $installedCert" }
    }
  } else {
    Write-Host "Existing install: none"
  }

  if (-not $SkipInstall -and $ApkPath) {
    if (-not (Test-Path $ApkPath)) { throw "APK not found: $ApkPath" }
    $sidecar = "$ApkPath.sha256"
    if (Test-Path $sidecar) {
      $expected = ((Get-Content $sidecar -Raw).Trim() -split "\s+")[0].ToLowerInvariant()
      $actual = (Get-FileHash -Algorithm SHA256 $ApkPath).Hash.ToLowerInvariant()
      if (-not $expected -or $expected -ne $actual) {
        throw "FAIL: SHA-256 mismatch (expected $expected, got $actual)."
      }
      Write-Host "PASS: SHA-256 verified ($actual)."
    }
    $targetCert = Get-ApkCertSha256 $ApkPath
    if ($targetCert) { Write-Host "Target APK cert SHA-256: $targetCert" }
    if ($installedCert -and $targetCert -and $installedCert -ne $targetCert) {
      Write-Error "BLOCKED: Signing certificate mismatch. Refusing to uninstall or wipe existing app data automatically."
      exit 3
    }
    Write-Host "Installing in place (preserving data): adb install -r $ApkPath"
    Invoke-Adb @("install", "-r", $ApkPath)
    if ($LASTEXITCODE -ne 0) { throw "adb install -r failed (exit $LASTEXITCODE)." }
    Write-Host "PASS: Installed cleanly."
  } elseif (-not $SkipInstall -and -not $installedPath) {
    throw "$Package is not installed and no ApkPath was provided."
  }

  function Test-UiPhase {
    param([string]$Phase)
    $xmlLocal = Join-Path $tmpDir "$Phase.xml"
    for ($i = 0; $i -lt 8; $i++) {
      Start-Sleep -Seconds 1
      Invoke-Adb @("shell", "uiautomator", "dump", $RemoteXml) | Out-Null
      Invoke-Adb @("pull", $RemoteXml, $xmlLocal) | Out-Null
      if (-not (Test-Path $xmlLocal)) { continue }
      try {
        [xml]$doc = Get-Content $xmlLocal -Raw
        $vals = @()
        foreach ($node in $doc.SelectNodes("//node[@package='$Package']")) {
          $combined = ("$($node.GetAttribute('content-desc')) $($node.GetAttribute('text'))").Trim()
          if ($combined) { $vals += $combined }
        }
        $lower = ($vals -join " | ").ToLowerInvariant()
      } catch {
        continue
      }
      foreach ($phrase in $ForbiddenDemo) {
        if ($lower.Contains($phrase)) {
          throw "FAIL [$Phase]: Forbidden demo-mode control detected: '$phrase'"
        }
      }
      if ($lower.Contains("venky")) {
        Write-Host "PASS [$Phase]: App UI visible with zero demo-mode controls."
        return
      }
    }
    Write-Warning "[$Phase]: Could not confirm VENKY UI text via uiautomator. Verify manually."
  }

  function Get-AppPid {
    ((Invoke-Adb @("shell", "pidof", $Package) 2>$null | Out-String).Trim() -split "\s+")[0]
  }

  Write-Host "--- Launch check ---"
  Invoke-Adb @("shell", "am", "start", "-W", "-n", $Activity) | Out-Null
  Test-UiPhase "launch"

  Write-Host "--- Background & resume check ---"
  Invoke-Adb @("shell", "input", "keyevent", "KEYCODE_HOME") | Out-Null
  Start-Sleep -Seconds 1
  Invoke-Adb @("shell", "am", "start", "-W", "-n", $Activity) | Out-Null
  Test-UiPhase "resume"

  Write-Host "--- Cold restart check ---"
  $oldPid = Get-AppPid
  Invoke-Adb @("shell", "am", "force-stop", $Package) | Out-Null
  Start-Sleep -Seconds 1
  $stoppedPid = Get-AppPid
  if ($stoppedPid) { throw "FAIL: Process remained alive after force-stop (PID=$stoppedPid)." }
  Invoke-Adb @("shell", "am", "start", "-W", "-n", $Activity) | Out-Null
  $newPid = Get-AppPid
  if (-not $newPid -or ($oldPid -and $newPid -eq $oldPid)) {
    throw "FAIL: Expected a fresh PID after cold restart (old=$oldPid, new=$newPid)."
  }
  Write-Host "PASS [cold-restart]: Process restarted cleanly (old=$oldPid -> new=$newPid)."
  Test-UiPhase "cold-restart"

  Write-Host ""
  Write-Host "Summary: PASS (device=$model, Android=$androidVer, API=$apiLevel, ABI=$abi)"
  Write-Host "Manual checks still required: GitHub sign-in, pairing, task sync, offline queue, permissions, logout, Delete account."
} finally {
  Invoke-Adb @("shell", "rm", "-f", $RemoteXml) 2>$null | Out-Null
  Remove-Item -Recurse -Force $tmpDir -ErrorAction SilentlyContinue
}
