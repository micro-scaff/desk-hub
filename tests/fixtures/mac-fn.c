/**
 * 用进程内的 Carbon 事件检验原生热键分发，不注册系统热键或向桌面发送按键。
 */
#define NAPI_VERSION 8
#include <node_api.h>
#include <Carbon/Carbon.h>
#include <ApplicationServices/ApplicationServices.h>
#include <assert.h>
#include <stdbool.h>

static bool held;
static int notifications;

/**
 * 模拟独立的 Fn 键状态，并确认原生模块查询的是实体键码。
 * @param source 键盘状态来源。
 * @param key 查询的虚拟键码。
 * @returns 当前用例设置的 Fn 状态。
 */
static bool readKey(CGEventSourceStateID source, CGKeyCode key) {
    assert(source == kCGEventSourceStateHIDSystemState);
    assert(key == kVK_Function);
    return held;
}

// 模拟 F1 始终带 Fn 标记，只有独立键码能区分两种按法。
#define CGEventSourceFlagsState(source) kCGEventFlagMaskSecondaryFn
#define CGEventSourceKeyState readKey
#define napi_call_threadsafe_function(callback, data, mode) (++notifications)
#include "../../src/platform/shortcuts/mac-fn.c"

/**
 * 对同一个热键依次模拟单按、组合按下和松开 Fn 后再按。
 * @returns 全部断言通过时返回零。
 */
int main(void) {
    assert(keyCode("Fn+F1") == kVK_F1);
    assert(keyCode("Fn+1") == kVK_ANSI_1);
    assert(keyCode("F1") == -1);
    assert(keyCode("Fn+F2") == -1);
    assert(keyCode("Fn+Shift+F1") == -1);

    EventRef event = NULL;
    EventHotKeyID id = {signature, 7};
    assert(CreateEvent(NULL, kEventClassKeyboard, kEventHotKeyPressed, 0, kEventAttributeNone, &event) == noErr);
    assert(SetEventParameter(event, kEventParamDirectObject, typeEventHotKeyID, sizeof(id), &id) == noErr);
    slots[0] = (Binding){.ref = (EventHotKeyRef)event, .id = id.id, .code = keyCode("Fn+F1")};

    assert(pressed(NULL, event, NULL) == eventNotHandledErr && notifications == 0);
    held = true;
    assert(pressed(NULL, event, NULL) == noErr && notifications == 1);
    held = false;
    assert(pressed(NULL, event, NULL) == eventNotHandledErr && notifications == 1);

    slots[0].code = keyCode("Fn+1");
    assert(pressed(NULL, event, NULL) == noErr && notifications == 2);
    ReleaseEvent(event);
    return 0;
}
