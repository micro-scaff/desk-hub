// Electron 的 panel 在 macOS 27 上可能只保留了样式位，点击仍会激活整个应用。
#define NAPI_VERSION 8
#include <node_api.h>
#include <string.h>
#import <AppKit/AppKit.h>

@interface NSWindow (DeskHubPanel)
- (void)_setPreventsActivation:(BOOL)prevent;
@end

static BOOL protectPanel(void *view) {
    if (!view || ![NSThread isMainThread]) return NO;

    @try {
        // 只比较本进程窗口的内容视图，不解引用外部传入的地址。
        for (NSWindow *window in NSApp.windows) {
            if ((__bridge void *)window.contentView != view) continue;
            if (!(window.styleMask & NSWindowStyleMaskNonactivatingPanel) ||
                ![window respondsToSelector:@selector(_setPreventsActivation:)]) return NO;

            [window _setPreventsActivation:YES];
            return YES;
        }
    } @catch (NSException *exception) {
        return NO;
    }
    return NO;
}

static napi_value preventActivation(napi_env env, napi_callback_info info) {
    size_t count = 1, length = 0;
    napi_value handle, result;
    void *bytes = NULL, *view = NULL;
    bool buffer = false;
    if (napi_get_cb_info(env, info, &count, &handle, NULL, NULL) == napi_ok && count == 1 &&
        napi_is_buffer(env, handle, &buffer) == napi_ok && buffer &&
        napi_get_buffer_info(env, handle, &bytes, &length) == napi_ok &&
        bytes && length == sizeof(view)) {
        memcpy(&view, bytes, sizeof(view));
    }
    napi_get_boolean(env, protectPanel(view), &result);
    return result;
}

NAPI_MODULE_INIT() {
    napi_property_descriptor method = {
        "preventActivation", NULL, preventActivation, NULL, NULL, NULL, napi_default, NULL
    };
    napi_define_properties(env, exports, 1, &method);
    return exports;
}
