/**
 * 管理 ScreenCaptureKit 显示器对象。仅缓存通过实际取屏校验的显示器，
 * 不缓存窗口、过滤器、屏幕像素或 SCShareableContent。
 */
#pragma once

@interface DHDisplayLookup : NSObject {
@public
    dispatch_group_t ready;
    dispatch_time_t deadline;
    NSUInteger generation;
    NSArray *displays;
}
@end
@implementation DHDisplayLookup
@end

static NSArray *recentDisplays;
static NSUInteger generation;

/**
 * 原生枚举与所有屏幕共用一次等待预算。
 * @returns 本轮系统请求的截止时间。
 */
static dispatch_time_t captureDeadline(void) {
    return dispatch_time(DISPATCH_TIME_NOW, 600 * NSEC_PER_MSEC);
}

/**
 * 显示器变化、唤醒、权限丢失或采集失败时废弃缓存及尚未完成的请求。
 * @param env 当前 Node 环境。
 * @param info 无参调用信息。
 * @returns 无返回值。
 */
static napi_value invalidateDisplays(napi_env env, napi_callback_info info) {
    (void)env;
    (void)info;
    @synchronized([DHDisplayLookup class]) {
        recentDisplays = nil;
        generation++;
    }
    return NULL;
}

/**
 * 在工作线程发起一次系统枚举，自测构建只允许访问本进程窗口。
 * @param receive 枚举完成时接收本轮内容或错误的回调。
 * @returns 无返回值。
 */
static void enumerateContent(void (^receive)(SCShareableContent *, NSError *)) API_AVAILABLE(macos(14.0)) {
#if DESKHUB_CAPTURE_SELF_TEST
    if (@available(macOS 14.4, *)) {
        [SCShareableContent getCurrentProcessShareableContentWithCompletionHandler:receive];
    } else {
        receive(nil, nil);
    }
#else
    [SCShareableContent getShareableContentExcludingDesktopWindows:YES onScreenWindowsOnly:YES
                                               completionHandler:receive];
#endif
}

/**
 * 读取当前显示器和待排除的窗口，供未预枚举的请求或刷新使用。
 * @param deadline 读取与采集共用的截止时间。
 * @returns 系统枚举结果，超时或失败返回 nil。
 */
static SCShareableContent *contentForCapture(dispatch_time_t deadline) API_AVAILABLE(macos(14.0)) {
    dispatch_semaphore_t ready = dispatch_semaphore_create(0);
    __block SCShareableContent *result = nil;
    enumerateContent(^(SCShareableContent *content, NSError *error) {
        if (!error) result = content;
        dispatch_semaphore_signal(ready);
    });
    return dispatch_semaphore_wait(ready, deadline) == 0 ? result : nil;
}

#if !DESKHUB_CAPTURE_SELF_TEST
static const napi_type_tag lookupTag = {0xa23af46b345d492fULL, 0x94149fc901adb3c8ULL};

/**
 * 归还 JS 句柄持有的引用，迟到的枚举回调仍独立持有本轮对象。
 * @param env 当前 Node 环境。
 * @param data 枚举任务指针。
 * @param hint 保留参数。
 * @returns 无返回值。
 */
static void releaseLookup(napi_env env, void *data, void *hint) {
    (void)env;
    (void)hint;
    (void)CFBridgingRelease(data);
}

/**
 * 从本模块签发的句柄取回枚举任务，不接受其他类型的原生对象。
 * @param env 当前 Node 环境。
 * @param value 传入的预枚举句柄。
 * @returns 枚举任务，句柄无效时返回 nil。
 */
static DHDisplayLookup *unwrapLookup(napi_env env, napi_value value) {
    bool matches = false;
    void *data;
    if (napi_check_object_type_tag(env, value, &lookupTag, &matches) || !matches ||
        napi_unwrap(env, value, &data)) return nil;
    return (__bridge DHDisplayLookup *)data;
}
#endif

/**
 * 用户触发截图且需要等待桌宠隐藏时，仅启动元数据枚举，完成前不读像素。
 * @param env 当前 Node 环境。
 * @param info 无参调用信息。
 * @returns 本轮专用句柄。缓存命中或系统不支持时返回 undefined。
 */
static napi_value prepareDisplays(napi_env env, napi_callback_info info) {
    (void)info;
#if DESKHUB_CAPTURE_SELF_TEST
    (void)env;
#else
    if (@available(macOS 14.0, *)) {
        DHDisplayLookup *lookup = [DHDisplayLookup new];
        @synchronized([DHDisplayLookup class]) {
            if (recentDisplays) return NULL;
            lookup->generation = generation;
        }
        napi_value token;
        if (napi_create_object(env, &token) || napi_type_tag_object(env, token, &lookupTag)) return NULL;
        void *data = (__bridge_retained void *)lookup;
        if (napi_wrap(env, token, data, releaseLookup, NULL, NULL)) {
            releaseLookup(env, data, NULL);
            return NULL;
        }
        lookup->deadline = captureDeadline();
        lookup->ready = dispatch_group_create();
        dispatch_group_enter(lookup->ready);
        dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
            enumerateContent(^(SCShareableContent *content, NSError *error) {
                if (!error) lookup->displays = [content.displays copy];
                dispatch_group_leave(lookup->ready);
            });
        });
        return token;
    }
#endif
    return NULL;
}
