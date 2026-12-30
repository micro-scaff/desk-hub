// 关闭透明面板的系统窗口动画，并按系统版本补充非激活点击保护。
#define NAPI_VERSION 8
#include <node_api.h>
#include <string.h>
#import <AppKit/AppKit.h>

@interface NSWindow (DeskHubPanel)
- (void)_setPreventsActivation:(BOOL)prevent;
@end

static BOOL configurePanel(void *view, bool preventActivation) {
    if (!view || ![NSThread isMainThread]) return NO;

    @try {
        // 只比较本进程窗口的内容视图，不解引用外部传入的地址。
        for (NSWindow *window in NSApp.windows) {
            if ((__bridge void *)window.contentView != view) continue;
            if (!(window.styleMask & NSWindowStyleMaskNonactivatingPanel)) return NO;

            // 隐藏和恢复时的缩放与淡入淡出都会使连续截图捕获到过渡画面。
            window.animationBehavior = NSWindowAnimationBehaviorNone;
            if (!preventActivation) return YES;
            if (![window respondsToSelector:@selector(_setPreventsActivation:)]) return NO;
            [window _setPreventsActivation:YES];
            return YES;
        }
    } @catch (NSException *exception) {
        return NO;
    }
    return NO;
}

static napi_value configure(napi_env env, napi_callback_info info) {
    size_t count = 2, length = 0;
    napi_value args[2], result;
    void *bytes = NULL, *view = NULL;
    bool buffer = false, preventActivation = false;
    if (napi_get_cb_info(env, info, &count, args, NULL, NULL) == napi_ok && count == 2 &&
        napi_get_value_bool(env, args[1], &preventActivation) == napi_ok &&
        napi_is_buffer(env, args[0], &buffer) == napi_ok && buffer &&
        napi_get_buffer_info(env, args[0], &bytes, &length) == napi_ok &&
        bytes && length == sizeof(view)) {
        memcpy(&view, bytes, sizeof(view));
    }
    napi_get_boolean(env, configurePanel(view, preventActivation), &result);
    return result;
}

NAPI_MODULE_INIT() {
    napi_property_descriptor method = {
        "configure", NULL, configure, NULL, NULL, NULL, napi_default, NULL
    };
    napi_define_properties(env, exports, 1, &method);
    return exports;
}
