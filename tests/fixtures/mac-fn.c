/**
 * 用进程内的 Carbon 事件检验原生热键分发和计时，不注册系统热键或向桌面发送按键。
 */
#define NAPI_VERSION 8
#include <node_api.h>
#include <Carbon/Carbon.h>
#include <ApplicationServices/ApplicationServices.h>
#include <assert.h>
#include <stdbool.h>

static bool held;
static int notifications;
static int deliveries;
static EventTime now;
static void *queued;
static bool busy;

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

/**
 * 模拟容量为一的非阻塞队列，保留先入队的事件。
 * @param notify 热键绑定的通知句柄。
 * @param data 随事件入队的可选诊断信息。
 * @param mode 原生模块请求的入队模式。
 * @returns 入队成功或队列已满。
 */
static napi_status enqueue(napi_threadsafe_function notify, void *data, napi_threadsafe_function_call_mode mode) {
    (void)notify;
    assert(mode == napi_tsfn_nonblocking);
    if (busy) return napi_queue_full;
    busy = true;
    queued = data;
    notifications++;
    return napi_ok;
}

/**
 * 模拟执行原来的无参数截图回调。
 * @param env 测试中的运行环境。
 * @param receiver 回调的调用对象。
 * @param callback 快捷键对应的回调。
 * @param argc 实际参数数量。
 * @param argv 实际参数列表。
 * @param result 未使用的回调返回值。
 * @returns 回调调用状态。
 */
static napi_status deliver(napi_env env, napi_value receiver, napi_value callback,
                           size_t argc, const napi_value *argv, napi_value *result) {
    assert(env && callback && !receiver && !argc && !argv && !result);
    deliveries++;
    return napi_ok;
}

// 模拟 F1 始终带 Fn 标记，只有独立键码能区分两种按法。
#define CGEventSourceFlagsState(source) kCGEventFlagMaskSecondaryFn
#define CGEventSourceKeyState readKey
#define GetCurrentEventTime() now
#define napi_call_threadsafe_function enqueue
#define napi_get_undefined(env, value) (*(value) = NULL, napi_ok)
#define napi_call_function deliver
#include "../../src/platform/shortcuts/mac-fn.c"

/**
 * 对同一个热键模拟单按、快速重按、排队后松开和注销时清理未消费通知。
 * @returns 全部断言通过时返回零。
 */
int main(void) {
    initShortcutTiming();
    assert(keyCode("Fn+F1") == kVK_F1);
    assert(keyCode("Fn+1") == kVK_ANSI_1);
    assert(keyCode("F1") == -1);
    assert(keyCode("Fn+F2") == -1);
    assert(keyCode("Fn+Shift+F1") == -1);

    EventRef event = NULL;
    EventHotKeyID id = {signature, 7};
    assert(CreateEvent(NULL, kEventClassKeyboard, kEventHotKeyPressed, 1, kEventAttributeNone, &event) == noErr);
    assert(SetEventParameter(event, kEventParamDirectObject, typeEventHotKeyID, sizeof(id), &id) == noErr);
    slots[0] = (Binding){.ref = (EventHotKeyRef)event, .id = id.id, .code = keyCode("Fn+F1")};

    now = 1.006;
    assert(pressed(NULL, event, NULL) == eventNotHandledErr && notifications == 0);
    held = true;
    assert(pressed(NULL, event, NULL) == noErr && notifications == 1);
    assert((queued != NULL) == timingEnabled);
    now = 1.010;
    assert(pressed(NULL, event, NULL) == noErr && notifications == 1);
    assert(pressed(NULL, event, NULL) == noErr && notifications == 1);
    held = false;
    assert(pressed(NULL, event, NULL) == eventNotHandledErr && notifications == 1);

    // 先前成功入队的按键不能被后续重按或松开覆盖。
    now = 1.023;
    if (timingEnabled) {
        deliverTimed((napi_env)event, (napi_value)event, NULL, queued);
        assert(deliveries == 1);
        deliverTimed((napi_env)event, (napi_value)event, NULL, NULL);
        assert(deliveries == 2);
    }
    busy = false;
    slots[0].code = keyCode("Fn+1");
    assert(pressed(NULL, event, NULL) == noErr && notifications == 2);
    if (timingEnabled) {
        deliverTimed(NULL, NULL, NULL, queued);
        assert(deliveries == 2);
    }
    ReleaseEvent(event);
    return 0;
}
