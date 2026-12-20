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
