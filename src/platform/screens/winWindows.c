// 独立进程只向父进程返回窗口编号和四条边，不采集窗口内容、进程名或标题。
#define WIN32_LEAN_AND_MEAN
#define _WIN32_WINNT 0x0601
#include <windows.h>
#include <dwmapi.h>

// 两端与 macOS 共用五个双精度数的记录格式，首项是无符号窗口编号。
static double records[512][5];
static DWORD count;

static void enableDpi(void) {
    // 动态加载，兼容没有分屏缩放接口的 Win7。
    typedef BOOL (WINAPI *SetDpi)(HANDLE);
    SetDpi set = (SetDpi)GetProcAddress(GetModuleHandleW(L"user32.dll"), "SetProcessDpiAwarenessContext");
    if (!set || (!set((HANDLE)-4) && !set((HANDLE)-3))) SetProcessDPIAware();
}

static BOOL shellWindow(HWND window) {
    WCHAR name[256];
    if (!GetClassNameW(window, name, 256)) return TRUE;
    return !lstrcmpW(name, L"Progman") || !lstrcmpW(name, L"WorkerW") ||
           !lstrcmpW(name, L"Shell_TrayWnd") || !lstrcmpW(name, L"Shell_SecondaryTrayWnd") ||
           !lstrcmpW(name, L"tooltips_class32") || !lstrcmpW(name, L"SysShadow");
}

static BOOL CALLBACK collect(HWND window, LPARAM data) {
    (void)data;
    if (!IsWindowVisible(window) || IsIconic(window) || shellWindow(window)) return TRUE;

    // DWMWA_CLOAKED 从 Windows 8 开始可用，旧版系统忽略此检查。
    DWORD cloaked = 0;
    if (SUCCEEDED(DwmGetWindowAttribute(window, 14, &cloaked, sizeof(cloaked))) && cloaked) return TRUE;
    LONG styles = GetWindowLongW(window, GWL_EXSTYLE);
    if (styles & WS_EX_LAYERED) {
        BYTE alpha;
        DWORD flags;
        if ((styles & WS_EX_TRANSPARENT) ||
            (GetLayeredWindowAttributes(window, NULL, &alpha, &flags) && (flags & LWA_ALPHA) && !alpha)) return TRUE;
    }

    // DWM 给出实际可见边界，省去透明的缩放手柄。关闭合成时退回传统窗口边界。
    RECT rect;
    if (FAILED(DwmGetWindowAttribute(window, DWMWA_EXTENDED_FRAME_BOUNDS, &rect, sizeof(rect))) &&
        !GetWindowRect(window, &rect)) return TRUE;
    if (rect.right <= rect.left || rect.bottom <= rect.top) return TRUE;

    double *row = records[count++];
    row[0] = HandleToULong(window);
    row[1] = rect.left;
    row[2] = rect.top;
    row[3] = rect.right;
    row[4] = rect.bottom;
    return count < 512;
}

int main(void) {
    enableDpi();
    EnumWindows(collect, 0);
    DWORD size = (DWORD)sizeof(records[0]) * count;
    DWORD written;
    return WriteFile(GetStdHandle(STD_OUTPUT_HANDLE), records, size, &written, NULL) && written == size ? 0 : 1;
}
