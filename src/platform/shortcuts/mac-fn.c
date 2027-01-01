/**
 * 为 Electron 注册 macOS 的 Fn 组合热键，仅在录制或命中时读取按键状态，按需诊断分发耗时。
 */
#define NAPI_VERSION 8
#include <node_api.h>
#include <Carbon/Carbon.h>
#include <ApplicationServices/ApplicationServices.h>
#include <stdbool.h>
#include <string.h>
#include "mac-fn-timing.h"

typedef struct {
    EventHotKeyRef ref;
    UInt32 id;
    napi_threadsafe_function notify;
    UInt32 code;
} Binding;

// 保存设置时先试注册新键，写盘成功后才释放旧键。
static Binding slots[2];
static UInt32 nextId = 0;
static EventHandlerRef handler;
static const OSType signature = 'DsFn';

/**
 * 映射 Fn 组合的主键，功能键只接受完整的 Fn + F1 组合。
 * @param combo 待注册的快捷键。
 * @returns macOS 虚拟键码，不支持的组合返回 -1。
 */
static int keyCode(const char *combo) {
    if (strncmp(combo, "Fn+", 3)) return -1;
    if (strcmp(combo, "Fn+F1") == 0) return kVK_F1;
    const char *key = strrchr(combo, '+') + 1;
    if (strlen(key) != 1) return -1;

    static const char keys[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789`-=[]\\;',./";
    static const UInt32 codes[] = {
        kVK_ANSI_A, kVK_ANSI_B, kVK_ANSI_C, kVK_ANSI_D, kVK_ANSI_E, kVK_ANSI_F,
        kVK_ANSI_G, kVK_ANSI_H, kVK_ANSI_I, kVK_ANSI_J, kVK_ANSI_K, kVK_ANSI_L,
        kVK_ANSI_M, kVK_ANSI_N, kVK_ANSI_O, kVK_ANSI_P, kVK_ANSI_Q, kVK_ANSI_R,
        kVK_ANSI_S, kVK_ANSI_T, kVK_ANSI_U, kVK_ANSI_V, kVK_ANSI_W, kVK_ANSI_X,
        kVK_ANSI_Y, kVK_ANSI_Z, kVK_ANSI_0, kVK_ANSI_1, kVK_ANSI_2, kVK_ANSI_3,
        kVK_ANSI_4, kVK_ANSI_5, kVK_ANSI_6, kVK_ANSI_7, kVK_ANSI_8, kVK_ANSI_9,
        kVK_ANSI_Grave, kVK_ANSI_Minus, kVK_ANSI_Equal, kVK_ANSI_LeftBracket,
        kVK_ANSI_RightBracket, kVK_ANSI_Backslash, kVK_ANSI_Semicolon,
        kVK_ANSI_Quote, kVK_ANSI_Comma, kVK_ANSI_Period, kVK_ANSI_Slash
    };
    _Static_assert(sizeof(keys) - 1 == sizeof(codes) / sizeof(codes[0]), "key map");
    const char *match = strchr(keys, *key);
    return match ? (int)codes[match - keys] : -1;
}

/**
 * 功能键事件本身可能带有 Fn 标记，单独查询键盘的 Fn 键码。
 * @returns 实体 Fn 是否按下。
 */
static bool physicalFnDown(void) {
    return CGEventSourceKeyState(kCGEventSourceStateHIDSystemState, kVK_Function);
}

/**
 * 仅在注册项匹配且满足实体键条件时通知 Electron。
 * @param call Carbon 事件调用链。
 * @param event 系统热键按下事件。
 * @param context 注册处理器时传入的上下文。
 * @returns 已通知时返回 noErr，否则交由后续处理器处理。
 */
static OSStatus pressed(EventHandlerCallRef call, EventRef event, void *context) {
    EventHotKeyID hotkey;
    if (GetEventParameter(event, kEventParamDirectObject, typeEventHotKeyID, NULL,
                          sizeof(hotkey), NULL, &hotkey) || hotkey.signature != signature) {
        return eventNotHandledErr;
    }
    for (int i = 0; i < 2; i++) {
        if (slots[i].ref && slots[i].id == hotkey.id) {
            EventTime handled = timingEnabled ? GetCurrentEventTime() : 0;
            if (slots[i].code == kVK_F1 && !physicalFnDown()) {
                if (timingEnabled) reportSkipped(true, handled);
                return eventNotHandledErr;
            }
            if (timingEnabled) {
                enqueueTimed(slots[i].notify, event, handled);
            } else {
                napi_call_threadsafe_function(slots[i].notify, NULL, napi_tsfn_nonblocking);
            }
            return noErr;
        }
    }
    return eventNotHandledErr;
}

static void release(Binding *slot) {
    if (!slot->ref) return;
    UnregisterEventHotKey(slot->ref);
    napi_release_threadsafe_function(slot->notify, napi_tsfn_abort);
    *slot = (Binding){0};
}

/**
 * 注册 Fn 热键，功能键只接受不带其他修饰键的 Fn + F1。
 * @param env Node 原生模块环境。
 * @param info 快捷键字符串与触发回调。
 * @returns 注册标识，注册失败时返回零。
 */
static napi_value bindKey(napi_env env, napi_callback_info info) {
    napi_value args[2], result, name;
    size_t count = 2, length;
    char combo[64];
    napi_get_cb_info(env, info, &count, args, NULL, NULL);
    napi_create_uint32(env, 0, &result);
    if (count != 2 || napi_get_value_string_utf8(env, args[0], combo, sizeof(combo), &length)
        || length >= sizeof(combo) - 1 || strlen(combo) != length) return result;

    int code = keyCode(combo);
    if (code < 0) return result;

    // Fn 在第 17 位，不能截断为传统的 UInt16 修饰键字段。
    UInt32 modifiers = kEventKeyModifierFnMask;
    if (strstr(combo, "+Command+")) modifiers |= cmdKey;
    if (strstr(combo, "+Control+")) modifiers |= controlKey;
    if (strstr(combo, "+Alt+")) modifiers |= optionKey;
    if (strstr(combo, "+Shift+")) modifiers |= shiftKey;

    Binding *slot = slots[0].ref ? &slots[1] : &slots[0];
    if (slot->ref) return result;
    if (!handler) {
        const EventTypeSpec type = {kEventClassKeyboard, kEventHotKeyPressed};
        if (InstallApplicationEventHandler(pressed, 1, &type, NULL, &handler)) return result;
    }
    EventHotKeyID hotkey = {signature, ++nextId};
    EventHotKeyRef ref = NULL;
    if (RegisterEventHotKey(code, modifiers, hotkey, GetApplicationEventTarget(),
                            kEventHotKeyExclusive, &ref)) return result;

    napi_create_string_utf8(env, "DeskHub Fn", NAPI_AUTO_LENGTH, &name);
    napi_threadsafe_function notify;
    if (napi_create_threadsafe_function(env, args[1], NULL, name, 1, 1, NULL, NULL,
                                        NULL, timingEnabled ? deliverTimed : NULL, &notify) != napi_ok) {
        UnregisterEventHotKey(ref);
        return result;
    }
    napi_unref_threadsafe_function(env, notify);
    *slot = (Binding){ref, hotkey.id, notify, (UInt32)code};
    napi_create_uint32(env, hotkey.id, &result);
    return result;
}

static napi_value unbindKey(napi_env env, napi_callback_info info) {
    napi_value arg;
    size_t count = 1;
    uint32_t id;
    napi_get_cb_info(env, info, &count, &arg, NULL, NULL);
    if (count && napi_get_value_uint32(env, arg, &id) == napi_ok) {
        for (int i = 0; i < 2; i++) if (slots[i].id == id) release(&slots[i]);
    }
    return NULL;
}

/**
 * 录制 F1 时只读实体 Fn，普通按键沿用会话修饰键状态。
 * @param env Node 原生模块环境。
 * @param info 可选的布尔参数，传入 true 时查询实体 Fn。
 * @returns 对应的 Fn 状态。
 */
static napi_value fnPressed(napi_env env, napi_callback_info info) {
    napi_value arg, result;
    size_t count = 1;
    bool physicalOnly = false;
    napi_get_cb_info(env, info, &count, &arg, NULL, NULL);
    if (count) napi_get_value_bool(env, arg, &physicalOnly);
    const bool down = physicalOnly ? physicalFnDown() :
        (CGEventSourceFlagsState(kCGEventSourceStateCombinedSessionState) & kCGEventFlagMaskSecondaryFn) != 0;
    napi_get_boolean(env, down, &result);
    return result;
}

static void cleanup(void *unused) {
    for (int i = 0; i < 2; i++) release(&slots[i]);
    if (handler) RemoveEventHandler(handler);
    handler = NULL;
}

/**
 * 初始化可选计时开关并安装热键接口和退出清理钩子。
 * @param env Node 原生模块环境。
 * @param exports 当前模块的导出对象。
 * @returns 已安装热键接口的模块对象。
 */
NAPI_MODULE_INIT() {
    initShortcutTiming();
    napi_property_descriptor api[] = {
        {"register", NULL, bindKey, NULL, NULL, NULL, napi_default, NULL},
        {"unregister", NULL, unbindKey, NULL, NULL, NULL, napi_default, NULL},
        {"fnPressed", NULL, fnPressed, NULL, NULL, NULL, napi_default, NULL}
    };
    napi_define_properties(env, exports, 3, api);
    napi_add_env_cleanup_hook(env, cleanup, NULL);
    return exports;
}
