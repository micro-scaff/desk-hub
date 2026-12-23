// 仅观察鼠标右键按下。保留最近一次坐标，不拦截或重发系统事件。
#define NAPI_VERSION 8
#include <node_api.h>
#import <AppKit/AppKit.h>

static id globalMonitor;
static id localMonitor;
static CGPoint location;
static BOOL pending;

static void recordPoint(NSEvent *event) {
    CGEventRef click = event.CGEvent;
    if (click) {
        location = CGEventGetLocation(click);
        pending = YES;
    }
}

static void cleanup(void *unused) {
    if (globalMonitor) [NSEvent removeMonitor:globalMonitor];
    if (localMonitor) [NSEvent removeMonitor:localMonitor];
    globalMonitor = nil;
    localMonitor = nil;
    pending = NO;
}

static napi_value start(napi_env env, napi_callback_info info) {
    cleanup(NULL);
    // 全局观察器只收到其他应用的事件，当前应用使用本地观察器。
    globalMonitor = [NSEvent addGlobalMonitorForEventsMatchingMask:NSEventMaskRightMouseDown
        handler:^(NSEvent *event) { recordPoint(event); }];
    localMonitor = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskRightMouseDown
        handler:^NSEvent *(NSEvent *event) {
            recordPoint(event);
            return event;
        }];
    return NULL;
}

static napi_value take(napi_env env, napi_callback_info info) {
    if (!pending) return NULL;
    pending = NO;
    napi_value point, x, y;
    napi_create_object(env, &point);
    napi_create_double(env, location.x, &x);
    napi_create_double(env, location.y, &y);
    napi_set_named_property(env, point, "x", x);
    napi_set_named_property(env, point, "y", y);
    return point;
}

static napi_value stop(napi_env env, napi_callback_info info) {
    cleanup(NULL);
    return NULL;
}

NAPI_MODULE_INIT() {
    napi_property_descriptor api[] = {
        {"start", NULL, start, NULL, NULL, NULL, napi_default, NULL},
        {"take", NULL, take, NULL, NULL, NULL, napi_default, NULL},
        {"stop", NULL, stop, NULL, NULL, NULL, napi_default, NULL}
    };
    napi_define_properties(env, exports, 3, api);
    napi_add_env_cleanup_hook(env, cleanup, NULL);
    return exports;
}
