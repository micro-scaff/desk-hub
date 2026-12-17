# Windows PowerShell 5.1, interactive session. No administrator privileges needed.
# Only our hidden controls and availability of public APIs are tested.
# No desktop enumeration, capture, hook installation, input or sharing.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

if (-not ('DeskHubProbe' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices;

public static class DeskHubProbe
{
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    private static extern IntPtr LoadLibraryW(string name);

    [DllImport("kernel32.dll", CharSet = CharSet.Ansi, ExactSpelling = true)]
    private static extern IntPtr GetProcAddress(IntPtr module, string name);

    [DllImport("kernel32.dll")]
    private static extern bool FreeLibrary(IntPtr module);

    public static bool HasExports(string dll, string[] symbols)
    {
        if (dll != "user32.dll" && dll != "UIAutomationCore.dll" && dll != "dwmapi.dll")
            return false;
        IntPtr handle = LoadLibraryW(Path.Combine(Environment.SystemDirectory, dll));
        if (handle == IntPtr.Zero) return false;
        try {
            foreach (string symbol in symbols) {
                if (GetProcAddress(handle, symbol) == IntPtr.Zero) return false;
            }
            return true;
        }
        finally { FreeLibrary(handle); }
    }
}
'@
}

$report = [ordered]@{
    OS = [Environment]::OSVersion.VersionString
    ProcessBits = 8 * [IntPtr]::Size
    DesktopWindowExports = [DeskHubProbe]::HasExports('user32.dll',
        @('GetForegroundWindow', 'GetWindowRect', 'WindowFromPoint'))
    DwmFrameExport = [DeskHubProbe]::HasExports('dwmapi.dll', @('DwmGetWindowAttribute'))
    CursorExports = [DeskHubProbe]::HasExports('user32.dll',
        @('GetCursorInfo', 'GetIconInfo', 'DrawIconEx'))
    ElementExports = [DeskHubProbe]::HasExports('UIAutomationCore.dll',
        @('UiaNodeFromHandle', 'UiaNodeFromPoint', 'UiaNavigate'))
    LayeredWindowExports = [DeskHubProbe]::HasExports('user32.dll',
        @('UpdateLayeredWindow', 'SetLayeredWindowAttributes'))
    PerWindowDpiExport = [DeskHubProbe]::HasExports('user32.dll', @('GetDpiForWindow'))
    VirtualDesktopManagerRegistered = Test-Path -LiteralPath 'Registry::HKEY_CLASSES_ROOT\CLSID\{AA509086-5CA9-4C25-8F95-589D3C07B48A}'
}

try {
    $api = [Windows.Foundation.Metadata.ApiInformation,Windows.Foundation.FoundationContract,ContentType=WindowsRuntime]
    $report.ShareManagerTypePresent = $api::IsTypePresent('Windows.ApplicationModel.DataTransfer.DataTransferManager')
} catch {
    $report.ShareManagerTypePresent = 'Not available from this host'
}

$form = New-Object System.Windows.Forms.Form
try {
    $form.ShowInTaskbar = $false
    $group = New-Object System.Windows.Forms.Panel
    $group.SetBounds(10, 10, 200, 100)
    $button = New-Object System.Windows.Forms.Button
    $button.SetBounds(20, 30, 100, 40)
    $button.Text = 'Sample'
    $form.Controls.Add($group)
    $group.Controls.Add($button)
    $report.HiddenWindow = ($form.Handle -ne [IntPtr]::Zero) -and (-not $form.Visible)
    $null = $button.Handle
    $report.LocalHierarchy = ($button.Parent -eq $group) -and ($group.Parent -eq $form)
    $report.LocalButtonRole = $button.AccessibilityObject.Role.ToString()
    $report.LocalAccessibleBounds = ($button.AccessibilityObject.Bounds -eq $group.RectangleToScreen($button.Bounds))
    $report.LocalRoundTrip = ($group.RectangleToClient($group.RectangleToScreen($button.Bounds)) -eq $button.Bounds)
} finally {
    $form.Dispose()
}

$report | ConvertTo-Json
