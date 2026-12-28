// Hosted QA only. Read the input desktop and foreground queue without
// switching desktops, sharing a thread's input queue or changing any policy.
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

public static class ArmDesktop {
    [StructLayout(LayoutKind.Sequential)]
    private struct GuiInfo {
        public int size, flags;
        public IntPtr active, focus, capture, menu, moving, caret;
        public int left, top, right, bottom;
    }
    [DllImport("kernel32.dll")] private static extern uint GetCurrentThreadId();
    [DllImport("kernel32.dll")] private static extern uint WTSGetActiveConsoleSessionId();
    [DllImport("wtsapi32.dll", ExactSpelling=true, SetLastError=true)]
    private static extern bool WTSQuerySessionInformationW(IntPtr server, int session, int kind, out IntPtr value, out int size);
    [DllImport("wtsapi32.dll")] private static extern void WTSFreeMemory(IntPtr value);
    [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
    [DllImport("user32.dll")] private static extern IntPtr GetAncestor(IntPtr window, uint kind);
    [DllImport("user32.dll")] private static extern bool GetGUIThreadInfo(uint thread, ref GuiInfo info);
    [DllImport("user32.dll")] private static extern IntPtr GetThreadDesktop(uint thread);
    [DllImport("user32.dll")] private static extern IntPtr GetProcessWindowStation();
    [DllImport("user32.dll", SetLastError=true)] private static extern IntPtr OpenInputDesktop(uint flags, bool inherit, uint access);
    [DllImport("user32.dll")] private static extern bool CloseDesktop(IntPtr desktop);
    [DllImport("user32.dll", EntryPoint="GetUserObjectInformationW", ExactSpelling=true, CharSet=CharSet.Unicode)]
    private static extern bool ReadName(IntPtr obj, int info, StringBuilder name, int length, out int used);
    [DllImport("user32.dll", EntryPoint="GetUserObjectInformationW", ExactSpelling=true)]
    private static extern bool ReadFlag(IntPtr obj, int info, out int value, int length, out int used);

    [StructLayout(LayoutKind.Sequential)]
    private struct LastInput { public uint size, tick; }
    [DllImport("user32.dll")] private static extern bool GetLastInputInfo(ref LastInput input);
    [DllImport("user32.dll", ExactSpelling=true)]
    private static extern bool SystemParametersInfoW(uint action, uint param, out uint value, uint flags);
    public static long UntilActivation() {
        var last = new LastInput { size = (uint)Marshal.SizeOf<LastInput>() };
        // SPI_GETFOREGROUNDLOCKTIMEOUT reads the session's policy. Never change it.
        if (!SystemParametersInfoW(0x2000, 0, out uint interval, 0) || !GetLastInputInfo(ref last))
            throw new InvalidOperationException("Foreground timing unavailable");
        uint idle = unchecked((uint)Environment.TickCount - last.tick);
        Console.WriteLine($"Foreground timeout={interval}ms, session idle={idle}ms");
        return Math.Max(0L, (long)interval - idle);
    }
    private static int SessionState() {
        if (!WTSQuerySessionInformationW(IntPtr.Zero, -1, 8, out var data, out int size))
            return -1;
        try { return size >= 4 ? Marshal.ReadInt32(data) : -1; }
        finally { WTSFreeMemory(data); }
    }
    private static string Name(IntPtr obj) {
        var text = new StringBuilder(256);
        if (obj == IntPtr.Zero || !ReadName(obj, 2, text, text.Capacity * 2, out _)) return "unavailable";
        return text.ToString().ToLowerInvariant();
    }
    private static int InputFlag(IntPtr desktop) {
        return desktop != IntPtr.Zero && ReadFlag(desktop, 6, out int value, 4, out _) ? value : -1;
    }
    private static string Owner(uint id) {
        if (id == 0) return "none";
        try {
            using (var p = Process.GetProcessById((int)id)) return p.ProcessName + "@" + p.SessionId;
        } catch { return "unavailable"; }
    }
    public static bool DesktopReady(IntPtr window, int pid, bool report) {
        var station = Name(GetProcessWindowStation());
        var local = GetThreadDesktop(GetCurrentThreadId());
        uint thread = GetWindowThreadProcessId(window, out uint owner);
        var target = thread == 0 ? IntPtr.Zero : GetThreadDesktop(thread);
        int state = SessionState(), localInput = InputFlag(local), targetInput = InputFlag(target);
        var input = OpenInputDesktop(0, false, 1); // DESKTOP_READOBJECTS only
        int error = input == IntPtr.Zero ? Marshal.GetLastWin32Error() : 0;
        string selected;
        try { selected = Name(input); }
        finally { if (input != IntPtr.Zero) CloseDesktop(input); }
        bool ready = owner == pid && pid > 0 && state == 0 && station == "winsta0"
            && localInput == 1 && targetInput == 1 && selected == "default"
            && Name(local) == selected && Name(target) == selected;
        if (report) {
            Console.WriteLine($"Session WTS state={state} (active=0), console={WTSGetActiveConsoleSessionId()}, station={station}");
            Console.WriteLine($"Desktop probe={Name(local)}, app={Name(target)}, selected={selected}, error={error}, receives-input probe={localInput} app={targetInput}, ready={ready}");
        }
        return ready;
    }
    public static bool OwnsQueue(IntPtr window, int pid, bool report) {
        IntPtr foreground = GetForegroundWindow();
        GetWindowThreadProcessId(foreground, out uint foregroundPid);
        GetWindowThreadProcessId(window, out uint owner);
        var info = new GuiInfo {size = Marshal.SizeOf<GuiInfo>()};
        bool read = GetGUIThreadInfo(0, ref info);
        IntPtr focusRoot = info.focus == IntPtr.Zero ? IntPtr.Zero : GetAncestor(info.focus, 2);
        bool match = read && window != IntPtr.Zero && pid == owner && pid == foregroundPid
            && foreground == window && info.active == window && focusRoot == window && (info.flags & 30) == 0;
        if (report) {
            Console.WriteLine($"Target PID={pid}, HWND={window}, ownerPID={owner}, foreground PID={foregroundPid}, name@session={Owner(foregroundPid)}, HWND={foreground}");
            Console.WriteLine($"GUI queue read={read}, active={info.active}, focusRoot={focusRoot}, flags={info.flags}, matches={match}");
        }
        return match && GetForegroundWindow() == window;
    }
}
