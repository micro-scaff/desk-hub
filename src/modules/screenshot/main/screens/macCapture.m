// ScreenCaptureKit 单次取屏。只按本进程窗口编号过滤，保留贴图、便签和其他应用。
#define NAPI_VERSION 8
#include <node_api.h>
#include <unistd.h>
#import <Foundation/Foundation.h>
#import <ScreenCaptureKit/ScreenCaptureKit.h>

@interface DHScreenFrame : NSObject {
@public
    uint32_t displayID, width, height;
    uint8_t *bytes;
    id pixels;
}
@end
@implementation DHScreenFrame
@end

@interface DHScreenRequest : NSObject {
@public
    NSMutableSet<NSNumber *> *excluded;
    NSMutableArray<DHScreenFrame *> *frames;
    NSUInteger generation;
    NSArray *displays;
    napi_async_work work;
    napi_deferred deferred;
    napi_ref buffers;
    BOOL success;
}
@end
@implementation DHScreenRequest
@end

// 只复用最近一次枚举的显示器对象，不保留 SCShareableContent、窗口、滤镜或像素。
static NSArray *recentDisplays;
static NSTimeInterval validUntil;
static NSUInteger generation;

static napi_value invalidateDisplays(napi_env env, napi_callback_info info) {
    (void)env;
    (void)info;
    @synchronized([DHScreenRequest class]) {
        recentDisplays = nil;
        generation++;
    }
    return NULL;
}

static SCShareableContent *contentForCapture(dispatch_time_t deadline) API_AVAILABLE(macos(14.0)) {
    dispatch_semaphore_t ready = dispatch_semaphore_create(0);
    __block SCShareableContent *result = nil;
    void (^receive)(SCShareableContent *, NSError *) = ^(SCShareableContent *content, NSError *error) {
        if (!error) result = content;
        dispatch_semaphore_signal(ready);
    };
#if DESKHUB_CAPTURE_SELF_TEST
    if (@available(macOS 14.4, *)) {
        [SCShareableContent getCurrentProcessShareableContentWithCompletionHandler:receive];
    } else {
        return nil;
    }
#else
    [SCShareableContent getShareableContentExcludingDesktopWindows:YES onScreenWindowsOnly:YES
                                               completionHandler:receive];
#endif
    return dispatch_semaphore_wait(ready, deadline) == 0 ? result : nil;
}

// 采集回调只保留系统像素缓冲。即使已超时，晚到的回调也不会碰 JS 的内存。
static BOOL copyPixels(DHScreenFrame *frame) {
    CVPixelBufferRef buffer = (__bridge CVPixelBufferRef)frame->pixels;
    size_t row = (size_t)frame->width * 4;
    if (!buffer || CVPixelBufferGetWidth(buffer) != frame->width ||
        CVPixelBufferGetHeight(buffer) != frame->height || CVPixelBufferIsPlanar(buffer) ||
        CVPixelBufferGetPixelFormatType(buffer) != kCVPixelFormatType_32BGRA ||
        CVPixelBufferLockBaseAddress(buffer, kCVPixelBufferLock_ReadOnly) != kCVReturnSuccess) return NO;
    const uint8_t *source = CVPixelBufferGetBaseAddress(buffer);
    size_t stride = CVPixelBufferGetBytesPerRow(buffer);
    BOOL valid = source && stride >= row;
    if (valid && stride == row) {
        memcpy(frame->bytes, source, row * frame->height);
    } else if (valid) {
        for (size_t y = 0; y < frame->height; y++) {
            memcpy(frame->bytes + y * row, source + y * stride, row);
        }
    }
    CVPixelBufferUnlockBaseAddress(buffer, kCVPixelBufferLock_ReadOnly);
    return valid;
}

static BOOL collect(DHScreenRequest *job) API_AVAILABLE(macos(14.0)) {
    // 枚举及各屏采集共用一次预算，原生接口停滞时尽早交给 Electron。
    dispatch_time_t deadline = dispatch_time(DISPATCH_TIME_NOW, 600 * NSEC_PER_MSEC);
    SCShareableContent *content = job->displays ? nil : contentForCapture(deadline);
    NSArray<SCDisplay *> *displays = job->displays ?: content.displays;
    if (!displays.count) return NO;
    NSMutableArray<SCWindow *> *excluded = [NSMutableArray array];
#if DESKHUB_CAPTURE_SELF_TEST
    NSMutableArray<SCWindow *> *included = [NSMutableArray array];
    NSArray<SCWindow *> *windows = content.windows;
#else
    NSArray<SCWindow *> *windows = job->excluded.count ? content.windows : nil;
#endif
    for (SCWindow *window in windows) {
        if (!window.isOnScreen || window.owningApplication.processID != getpid()) continue;
        if ([job->excluded containsObject:@(window.windowID)]) {
            [excluded addObject:window];
        }
#if DESKHUB_CAPTURE_SELF_TEST
        else [included addObject:window];
#endif
    }
    if (excluded.count != job->excluded.count) return NO;

    dispatch_group_t group = dispatch_group_create();
    for (DHScreenFrame *frame in job->frames) {
        SCDisplay *display = nil;
        for (SCDisplay *candidate in displays) {
            if (candidate.displayID == frame->displayID) {
                display = candidate;
                break;
            }
        }
        if (!display) return NO;
#if DESKHUB_CAPTURE_SELF_TEST
        if (!included.count) return NO;
        SCContentFilter *filter = [[SCContentFilter alloc] initWithDisplay:display includingWindows:included];
#else
        SCContentFilter *filter = [[SCContentFilter alloc] initWithDisplay:display excludingWindows:excluded];
#endif
        SCStreamConfiguration *config = [SCStreamConfiguration new];
        config.width = frame->width;
        config.height = frame->height;
        config.showsCursor = NO;
        config.captureResolution = SCCaptureResolutionBest;
        config.pixelFormat = kCVPixelFormatType_32BGRA;
        config.colorSpaceName = kCGColorSpaceSRGB;
        dispatch_group_enter(group);
        [SCScreenshotManager captureSampleBufferWithFilter:filter configuration:config
                                        completionHandler:^(CMSampleBufferRef sample, NSError *error) {
            if (sample && !error) frame->pixels = (__bridge id)CMSampleBufferGetImageBuffer(sample);
            dispatch_group_leave(group);
        }];
    }
    if (dispatch_group_wait(group, deadline)) return NO;
    for (DHScreenFrame *frame in job->frames) {
        if (!copyPixels(frame)) return NO;
        frame->pixels = nil;
    }
    if (content) {
        @synchronized([DHScreenRequest class]) {
            // 热插拔或唤醒前提交的旧请求不能再填充缓存。命中时不延长有效期。
            if (job->generation == generation) {
                recentDisplays = [displays copy];
                validUntil = NSProcessInfo.processInfo.systemUptime + 10;
            }
        }
    }
    return YES;
}

static void execute(napi_env env, void *data) {
    (void)env;
    @autoreleasepool {
        DHScreenRequest *job = (__bridge DHScreenRequest *)data;
        if (@available(macOS 14.0, *)) job->success = collect(job);
    }
}

static void complete(napi_env env, napi_status status, void *data) {
    DHScreenRequest *job = (__bridge_transfer DHScreenRequest *)data;
    @synchronized([DHScreenRequest class]) {
        if (job->generation != generation) job->success = NO;
    }
    napi_value result;
    if (status != napi_ok || !job->success || napi_get_reference_value(env, job->buffers, &result)) {
        napi_get_undefined(env, &result);
    }
    napi_resolve_deferred(env, job->deferred, result);
    napi_delete_reference(env, job->buffers);
    if (job->work) napi_delete_async_work(env, job->work);
}

static BOOL positive(napi_env env, napi_value value, uint32_t *out) {
    double n;
    if (napi_get_value_double(env, value, &n) || !(n >= 1 && n <= UINT32_MAX) || (uint32_t)n != n) return NO;
    *out = (uint32_t)n;
    return YES;
}

static BOOL field(napi_env env, napi_value obj, const char *key, uint32_t *out) {
    napi_value value;
    return !napi_get_named_property(env, obj, key, &value) && positive(env, value, out);
}

static napi_value capture(napi_env env, napi_callback_info info) {
    size_t argc = 2;
    napi_value args[2], value, buffers, name, promise;
    uint32_t count, displays;
    if (napi_get_cb_info(env, info, &argc, args, NULL, NULL) || argc != 2 ||
        napi_get_array_length(env, args[0], &count) || napi_get_array_length(env, args[1], &displays) ||
        !displays || displays > 64 || count > 256 || napi_create_array_with_length(env, displays, &buffers)) return NULL;

    DHScreenRequest *job = [DHScreenRequest new];
    @synchronized([DHScreenRequest class]) {
        job->generation = generation;
#if !DESKHUB_CAPTURE_SELF_TEST
        // 排除主窗或刷新浮层时必须重新枚举窗口。自测也总是重新校验本进程窗口。
        if (!count && NSProcessInfo.processInfo.systemUptime < validUntil) job->displays = recentDisplays;
#endif
    }
    job->excluded = [NSMutableSet set];
    job->frames = [NSMutableArray array];
    for (uint32_t i = 0; i < count; i++) {
        uint32_t windowID;
        if (napi_get_element(env, args[0], i, &value) || !positive(env, value, &windowID)) return NULL;
        [job->excluded addObject:@(windowID)];
    }
    for (uint32_t i = 0; i < displays; i++) {
        DHScreenFrame *frame = [DHScreenFrame new];
        if (napi_get_element(env, args[1], i, &value) || !field(env, value, "id", &frame->displayID) ||
            !field(env, value, "width", &frame->width) || !field(env, value, "height", &frame->height) ||
            frame->width > 16384 || frame->height > 16384 || frame->width * frame->height > 40000000) return NULL;
        // 预留 BMP 头，工作线程把 BGRA 直接写进最终缓冲区，JS 只补齐头部。
        const size_t header = 54;
        size_t size = frame->width * frame->height * 4;
        if (napi_create_buffer(env, header + size, (void **)&frame->bytes, &value) ||
            napi_set_element(env, buffers, i, value)) return NULL;
        memset(frame->bytes, 0, header);
        frame->bytes += header;
        [job->frames addObject:frame];
    }
    if (napi_create_string_utf8(env, "DeskHub ScreenCaptureKit", NAPI_AUTO_LENGTH, &name) ||
        napi_create_promise(env, &job->deferred, &promise) || napi_create_reference(env, buffers, 1, &job->buffers)) return NULL;
    void *data = (__bridge_retained void *)job;
    if (napi_create_async_work(env, NULL, name, execute, complete, data, &job->work) ||
        napi_queue_async_work(env, job->work)) complete(env, napi_cancelled, data);
    return promise;
}

NAPI_MODULE_INIT() {
    napi_property_descriptor api[] = {
        {"capture", NULL, capture, NULL, NULL, NULL, napi_default, NULL},
        {"invalidateDisplays", NULL, invalidateDisplays, NULL, NULL, NULL, napi_default, NULL}
    };
    napi_define_properties(env, exports, 2, api);
    return exports;
}
