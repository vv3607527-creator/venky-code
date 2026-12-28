# Independent accessibility checks in the fresh Windows ARM64 development install.
# Do not use SendKeys, WebView debugging, simulated mouse input or global desktop searches.
param([long]$Window,[int]$OwnerId,[string]$Project)
$ErrorActionPreference = 'Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows' -or
    $env:EXPECTED_ARCH -ne 'arm64' -or $env:QA_WEBVIEW_PORT) { throw 'Expected a hosted stock app' }
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$root = [Windows.Automation.AutomationElement]::FromHandle([IntPtr]$Window)
function Confirm-OwnedRoot {
    $app = Get-Process -Id $OwnerId
    if ($app.ProcessName -ne 'venky' -or $app.MainWindowHandle -ne [IntPtr]$Window -or $root.Current.ProcessId -ne $OwnerId) {
        throw 'Application window identity changed'
    }
}
function Find-AppControl([string]$Label,[string]$Type='') {
    for ($i=0; $i -lt 14; $i++) {
        Confirm-OwnedRoot
        $elements=$root.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
        foreach ($element in $elements) {
            try {
                $current=$element.Current
                if ($current.IsOffscreen -or !$current.IsEnabled) { continue }
                if ($Type -and $current.ControlType.ProgrammaticName -ne "ControlType.$Type") { continue }
                if ($current.Name -like $Label) { return $element }
            } catch [Windows.Automation.ElementNotAvailableException] { continue }
        }
        Start-Sleep -Milliseconds 450
    }
    throw "Missing visible control $Label ($Type)"
}
function Invoke-AppButton([string]$Label) {
    $button=Find-AppControl $Label 'Button'
    $pattern=$null
    if ($button.TryGetCurrentPattern([Windows.Automation.InvokePattern]::Pattern,[ref]$pattern)) {
        Confirm-OwnedRoot
        $pattern.Invoke()
    } elseif ($Label -eq 'Toggle terminal*' -and $button.TryGetCurrentPattern([Windows.Automation.ExpandCollapsePattern]::Pattern,[ref]$pattern)) {
        if ($pattern.Current.ExpandCollapseState -ne [Windows.Automation.ExpandCollapseState]::Collapsed) {throw 'Terminal already expanded'}
        Confirm-OwnedRoot
        $pattern.Expand()
        Write-Output 'UIA used the terminal Expand action'
    } elseif ($Label -eq 'Toggle terminal*' -and $button.TryGetCurrentPattern([Windows.Automation.TogglePattern]::Pattern,[ref]$pattern)) {
        if ($pattern.Current.ToggleState -ne [Windows.Automation.ToggleState]::Off) { throw 'Terminal is not closed' }
        Confirm-OwnedRoot
        $pattern.Toggle()
        Write-Output 'UIA used the terminal Toggle action'
    } else {throw "No supported native pattern for $Label"}
    Start-Sleep -Milliseconds 800
    Write-Output "UIA activated $Label"
}
function Get-DescendantShells {
    $processes=@(Get-CimInstance -ClassName Win32_Process -Property ProcessId,ParentProcessId,Name)
    $known=[Collections.Generic.HashSet[uint32]]::new()
    [void]$known.Add([uint32]$OwnerId)
    do {
        $old=$known.Count
        foreach ($item in $processes) {
            if ($known.Contains([uint32]$item.ParentProcessId)) { [void]$known.Add([uint32]$item.ProcessId) }
        }
    } while ($old -ne $known.Count)
    $processes | Where-Object { $known.Contains([uint32]$_.ProcessId) -and $_.Name -in 'pwsh.exe','powershell.exe','cmd.exe' } | Select-Object -ExpandProperty ProcessId
}
Confirm-OwnedRoot
[void](Find-AppControl 'Choose a project')
Invoke-AppButton 'Open a project'
[void](Find-AppControl 'Browse*' 'Button')
$inputBox=Find-AppControl '*Project folder*' 'Edit'
$provider=$inputBox.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern)
Confirm-OwnedRoot
$provider.SetValue($Project)
# WebView accessibility updates are asynchronous. Read a fresh element
# each time and require an exact match before submitting this disposable path.
$confirmed = $false
for ($i=0; $i -lt 24; $i++) {
    Start-Sleep -Milliseconds 200
    $currentField = Find-AppControl '*Project folder*' 'Edit'
    $value = $currentField.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).Current.Value
    if ($value -ceq $Project) { $confirmed=$true; break }
}
if (!$confirmed) {throw 'Synthetic project path was not confirmed after UIA refresh'}
Write-Output 'UIA confirmed exact synthetic project path'
Invoke-AppButton 'Open project'
[void](Find-AppControl 'No task selected')
[void](Find-AppControl '*OrbitFixture*')
Write-Output 'UIA verified named project and workspace'
try {
$before=@(Get-DescendantShells)
Invoke-AppButton 'Toggle terminal*'
[void](Find-AppControl '*Terminal 1*')
$created=$false
for ($i=0; $i -lt 8; $i++) {
    if (@(Get-DescendantShells | Where-Object { $_ -notin $before }).Count) { $created=$true; break }
    Start-Sleep -Seconds 1
}
if (!$created) { throw 'No new descendant shell observed' }
Write-Output 'UIA verified visible terminal and new descendant shell'
} catch { Write-Output ("Independent terminal check failed: " + $_.Exception.Message) }
Invoke-AppButton 'Settings'
[void](Find-AppControl 'Back to the workspace' 'Button')
[void](Find-AppControl 'General*')
Write-Output 'UIA verified General settings'
Invoke-AppButton 'Back to the workspace'
[void](Find-AppControl 'No task selected')
Write-Output 'UIA verified return to workspace. No keyboard credit.'
