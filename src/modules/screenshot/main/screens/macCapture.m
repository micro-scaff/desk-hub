/**
 * 对接 ScreenCaptureKit 单次取屏与 Node 异步任务，保留贴图、便签和其他应用。
 */
#define NAPI_VERSION 8
#include <node_api.h>
#include <unistd.h>
#import <Foundation/Foundation.h>
#import <ScreenCaptureKit/ScreenCaptureKit.h>
#import "macFrames.h"

/**
 * 在工作线程枚举并采集，不在 JS 线程等待系统返回像素。
 * @param env 当前 Node 环境。
 * @param data 当前取屏任务的指针。
 * @returns 无返回值。
 */
static void execute(napi_env env, void *data) {
    (void)env;
    @autoreleasepool {
        DHScreenRequest *job = (__bridge DHScreenRequest *)data;
        if (@available(macOS 14.0, *)) job->success = collect(job);
    }
}

/**
 * 返回通过检查的图像，仅当布局未失效时才允许本轮更新显示器缓存。
 * @param env 当前 Node 环境。
 * @param status 异步任务执行状态。
 * @param data 当前取屏任务的指针。
 * @returns 无返回值。
 */
static void complete(napi_env env, napi_status status, void *data) {
    DHScreenRequest *job = (__bridge_transfer DHScreenRequest *)data;
    @synchronized([DHDisplayLookup class]) {
        if (job->generation != generation) {
            job->success = NO;
        } else if (status == napi_ok && job->success) {
            recentDisplays = job->displays;
        }
    }
    napi_value result;
    if (status != napi_ok || !job->success || napi_get_reference_value(env, job->buffers, &result)) {
        napi_get_undefined(env, &result);
    }
    napi_resolve_deferred(env, job->deferred, result);
    napi_delete_reference(env, job->buffers);
    if (job->work) napi_delete_async_work(env, job->work);
}

/**
 * 读取严格的正整数参数。
 * @param env 当前 Node 环境。
 * @param value 待检查的 JS 数值。
 * @param out 有效时写入的整数指针。
 * @returns 是否为 32 位无符号正整数。
 */
static BOOL positive(napi_env env, napi_value value, uint32_t *out) {
    double n;
    if (napi_get_value_double(env, value, &n) || !(n >= 1 && n <= UINT32_MAX) || (uint32_t)n != n) return NO;
    *out = (uint32_t)n;
    return YES;
}

/**
 * 读取显示器参数对象中的正整数字段。
 * @param env 当前 Node 环境。
 * @param obj 参数对象。
 * @param key 字段名。
 * @param out 接收字段值的指针。
 * @returns 字段存在且为合法正整数时返回 true。
 */
static BOOL field(napi_env env, napi_value obj, const char *key, uint32_t *out) {
    napi_value value;
    return !napi_get_named_property(env, obj, key, &value) && positive(env, value, out);
}

/**
 * 校验目标屏幕、分配缓冲区并异步提交单次取屏。
 * @param env 当前 Node 环境。
 * @param info 排除的窗口编号、显示器尺寸和可选的预枚举句柄。
 * @returns 采集结果的 Promise，参数无效时返回 undefined。
 */
static napi_value capture(napi_env env, napi_callback_info info) {
    size_t argc = 3;
    napi_value args[3], value, buffers, name, promise;
    uint32_t count, displays;
    if (napi_get_cb_info(env, info, &argc, args, NULL, NULL) || argc < 2 ||
        napi_get_array_length(env, args[0], &count) || napi_get_array_length(env, args[1], &displays) ||
        !displays || displays > 64 || count > 256 || napi_create_array_with_length(env, displays, &buffers)) return NULL;

    DHScreenRequest *job = [DHScreenRequest new];
    @synchronized([DHDisplayLookup class]) {
        job->generation = generation;
#if !DESKHUB_CAPTURE_SELF_TEST
        // 只有普通首帧不需要校验排除列表。所有路径仍按当前显示器编号逐屏核对。
        if (!count) {
            job->displays = recentDisplays;
            if (!job->displays && argc == 3) {
                DHDisplayLookup *lookup = unwrapLookup(env, args[2]);
                if (lookup && lookup->generation == generation) job->lookup = lookup;
            }
        }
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

/**
 * 注册单次取屏、只读元数据准备及失效通知接口。
 * @returns 当前原生模块的公开接口。
 */
NAPI_MODULE_INIT() {
    napi_property_descriptor api[] = {
        {"prepareDisplays", NULL, prepareDisplays, NULL, NULL, NULL, napi_default, NULL},
        {"capture", NULL, capture, NULL, NULL, NULL, napi_default, NULL},
        {"invalidateDisplays", NULL, invalidateDisplays, NULL, NULL, NULL, napi_default, NULL}
    };
    napi_define_properties(env, exports, sizeof(api) / sizeof(*api), api);
    return exports;
}
