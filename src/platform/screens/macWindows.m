// 异步读取当前桌面的窗口层级。系统字典仅在工作线程内使用，不传出窗口名称等信息。
#define NAPI_VERSION 8
#include <node_api.h>
#import <CoreGraphics/CoreGraphics.h>
#import <Foundation/Foundation.h>

typedef struct {
    napi_deferred deferred;
    napi_async_work work;
    size_t count;
    double records[512][5];
} Snapshot;

static void collect(napi_env env, void *data) {
    (void)env;
    Snapshot *job = data;
    @autoreleasepool {
        CGWindowListOption options = kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements;
        NSArray *windows = CFBridgingRelease(CGWindowListCopyWindowInfo(options, kCGNullWindowID));
        CGWindowLevel normal = CGWindowLevelForKey(kCGNormalWindowLevelKey);
        CGWindowLevel dock = CGWindowLevelForKey(kCGDockWindowLevelKey);
        for (NSDictionary *entry in windows) {
            int layer = [entry[(__bridge NSString *)kCGWindowLayer] intValue];
            if (layer < normal || layer >= dock || [entry[(__bridge NSString *)kCGWindowAlpha] doubleValue] <= 0) continue;
            NSDictionary *bounds = entry[(__bridge NSString *)kCGWindowBounds];
            CGRect box;
            if (!bounds || !CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)bounds, &box)
                || CGRectIsEmpty(box)) continue;

            // 列表从前向后排序，保留点坐标的小数部分，交由各屏按自己的像素比例转换。
            double *row = job->records[job->count++];
            row[0] = [entry[(__bridge NSString *)kCGWindowNumber] unsignedIntValue];
            row[1] = CGRectGetMinX(box);
            row[2] = CGRectGetMinY(box);
            row[3] = CGRectGetMaxX(box);
            row[4] = CGRectGetMaxY(box);
            if (job->count == 512) break;
        }
    }
}

static void finish(napi_env env, napi_status status, void *data) {
    Snapshot *job = data;
    napi_value result;
    size_t size = sizeof(job->records[0]) * job->count;
    if (status != napi_ok || !size || napi_create_buffer_copy(env, size, job->records, NULL, &result)) {
        napi_get_undefined(env, &result);
    }
    napi_resolve_deferred(env, job->deferred, result);
    if (job->work) napi_delete_async_work(env, job->work);
    free(job);
}

static napi_value snapshot(napi_env env, napi_callback_info info) {
    (void)info;
    Snapshot *job = calloc(1, sizeof(Snapshot));
    napi_value name, promise;
    if (!job || napi_create_string_utf8(env, "DeskHub Window Snapshot", NAPI_AUTO_LENGTH, &name) ||
        napi_create_promise(env, &job->deferred, &promise)) {
        free(job);
        return NULL;
    }
    if (napi_create_async_work(env, NULL, name, collect, finish, job, &job->work) ||
        napi_queue_async_work(env, job->work)) finish(env, napi_generic_failure, job);
    return promise;
}

NAPI_MODULE_INIT() {
    (void)exports;
    napi_value result;
    if (napi_create_function(env, "snapshot", NAPI_AUTO_LENGTH, snapshot, NULL, &result)) return NULL;
    return result;
}
