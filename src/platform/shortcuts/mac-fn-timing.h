/**
 * 可选的 macOS 截图热键分段计时。只输出耗时和计数，不记录键值及事件时间戳。
 */
#pragma once
#include <node_api.h>
#include <Carbon/Carbon.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    EventTime event;
    EventTime handled;
} ShortcutTiming;

static bool timingEnabled;

/**
 * 在加载原生模块时读取一次开关，默认沿用无诊断数据的原生回调。
 * @returns {void} 无返回值。
 */
static void initShortcutTiming(void) {
    const char *value = getenv("DESKHUB_CAPTURE_TIMING");
    timingEnabled = value && strcmp(value, "1") == 0;
}

/**
 * 统计未送达的热键，同类事件每秒最多输出一次累计值，避免长按时刷屏。
 * @param filtered 是否因实体键校验被过滤，否则表示非阻塞入队失败。
 * @param now 当前系统运行时间，单位为秒。
 * @returns {void} 无返回值。
 */
static void reportSkipped(bool filtered, EventTime now) {
    static unsigned int count[2];
    static EventTime next[2];
    count[filtered]++;
    if (now < next[filtered]) return;
    next[filtered] = now + 1;
    fprintf(stderr, "[DeskHub shortcut ms] {\"%s\":%u}\n", filtered ? "filtered" : "dropped", count[filtered]);
}

/**
 * 仅在打开诊断时为成功入队的事件保留独立计时信息，内存不足仍按原路径通知。
 * @param notify 该组合键已注册的通知句柄。
 * @param event 本次命中的 Carbon 事件。
 * @param handled 原生处理器收到热键的时间，单位为秒。
 * @returns {void} 无返回值。
 */
static void enqueueTimed(napi_threadsafe_function notify, EventRef event, EventTime handled) {
    ShortcutTiming *sample = malloc(sizeof(*sample));
    if (sample) *sample = (ShortcutTiming){GetEventTime(event), handled};
    if (napi_call_threadsafe_function(notify, sample, napi_tsfn_nonblocking) != napi_ok) {
        free(sample);
        reportSkipped(false, handled);
    }
}

/**
 * 用 Carbon 同一时钟记录到达 JS 线程的耗时，先调用原来的无参回调，再写日志。
 * @param env 当前 Node 环境，清理未消费的通知时可能为空。
 * @param callback 原来的截图回调。
 * @param context 未使用的通知上下文。
 * @param data 当前事件的独立计时信息，可为空。
 * @returns {void} 无返回值。
 */
static void deliverTimed(napi_env env, napi_value callback, void *context, void *data) {
    (void)context;
    ShortcutTiming *sample = data;
    if (env && callback) {
        EventTime arrived = GetCurrentEventTime();
        napi_value receiver;
        if (napi_get_undefined(env, &receiver) == napi_ok) {
            napi_call_function(env, receiver, callback, 0, NULL, NULL);
        }
        if (sample) {
            fprintf(stderr, "[DeskHub shortcut ms] {\"eventToNative\":%.1f,\"nativeToJs\":%.1f}\n",
                    (sample->handled - sample->event) * 1000, (arrived - sample->handled) * 1000);
        }
    }
    free(sample);
}
