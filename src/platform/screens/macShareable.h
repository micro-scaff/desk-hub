/**
 * 在录屏选窗时补充其他桌面空间的可分享窗口。仅提取窗口编号和名称，不读取画面。
 */
#pragma once
#include <unistd.h>
#import <ScreenCaptureKit/ScreenCaptureKit.h>

@interface DHShareableWindows : NSObject {
@public
    napi_deferred deferred;
    napi_async_work work;
    NSArray<NSDictionary *> *rows;
}
@end
@implementation DHShareableWindows
@end

/**
 * 枚举普通应用窗口，排除桌面组件、系统面板、本进程和微小的辅助窗口。
 * @returns 每个窗口一条元数据，未授权、超时或系统拒绝时返回 nil。
 */
static NSArray<NSDictionary *> *readShareableRows(void) API_AVAILABLE(macos(12.3)) {
    if (!CGPreflightScreenCaptureAccess()) return nil;
    dispatch_semaphore_t ready = dispatch_semaphore_create(0);
    dispatch_time_t deadline = dispatch_time(DISPATCH_TIME_NOW, 1500 * NSEC_PER_MSEC);
    __block NSArray<SCWindow *> *windows = nil;
    // 迟到的系统回调只持有本次局部结果和信号量，不访问已结束的 Node 任务。
    [SCShareableContent getShareableContentExcludingDesktopWindows:YES onScreenWindowsOnly:NO
        completionHandler:^(SCShareableContent *content, NSError *error) {
            if (!error) windows = content.windows;
            dispatch_semaphore_signal(ready);
        }];
    if (dispatch_semaphore_wait(ready, deadline)) return nil;

    NSSet *excluded = [NSSet setWithArray:@[
        @"com.apple.dock", @"com.apple.WindowManager", @"com.apple.controlcenter",
        @"com.apple.systemuiserver", @"com.apple.notificationcenterui"
    ]];
    NSMutableArray *rows = [NSMutableArray array];
    for (SCWindow *window in windows) {
        SCRunningApplication *owner = window.owningApplication;
        if (!window.windowID || window.windowLayer != 0 || window.frame.size.width < 40 ||
            window.frame.size.height < 40 || owner.processID <= 0 || owner.processID == getpid() ||
            [excluded containsObject:owner.bundleIdentifier]) continue;
        NSString *app = owner.applicationName ?: @"";
        NSString *title = window.title ?: @"";
        if (!app.length && !title.length) continue;
        [rows addObject:@{@"id": @(window.windowID), @"app": app, @"title": title}];
    }
    return rows;
}

/**
 * 在工作线程等待系统枚举，旧系统仅保留 Electron 自身的选窗结果。
 * @param env 当前 Node 环境，工作线程不访问 JS 值。
 * @param data 本次选窗任务。
 * @returns 无返回值。
 */
static void collectShareable(napi_env env, void *data) {
    (void)env;
    @autoreleasepool {
        DHShareableWindows *job = (__bridge DHShareableWindows *)data;
        if (@available(macOS 12.3, *)) job->rows = readShareableRows();
    }
}

/**
 * 将窗口信息写入独立的 JS 数组，不把系统对象传出原生模块。
 * @param env 当前 Node 环境。
 * @param rows 已过滤的窗口记录。
 * @returns 窗口列表，转换失败时返回 NULL。
 */
static napi_value shareableList(napi_env env, NSArray<NSDictionary *> *rows) {
    napi_value list;
    if (napi_create_array_with_length(env, rows.count, &list)) return NULL;
    uint32_t index = 0;
    for (NSDictionary *row in rows) {
        napi_value item, number, app, title;
        if (napi_create_object(env, &item) ||
            napi_create_uint32(env, [row[@"id"] unsignedIntValue], &number) ||
            napi_create_string_utf8(env, [row[@"app"] UTF8String], NAPI_AUTO_LENGTH, &app) ||
            napi_create_string_utf8(env, [row[@"title"] UTF8String], NAPI_AUTO_LENGTH, &title) ||
            napi_set_named_property(env, item, "id", number) ||
            napi_set_named_property(env, item, "app", app) ||
            napi_set_named_property(env, item, "title", title) ||
            napi_set_element(env, list, index++, item)) return NULL;
    }
    return list;
}

/**
 * 回到 JS 线程返回窗口列表，并释放本次枚举的全部资源。
 * @param env 当前 Node 环境。
 * @param status 异步任务状态。
 * @param data 创建请求时保留的任务对象。
 * @returns 无返回值。
 */
static void finishShareable(napi_env env, napi_status status, void *data) {
    DHShareableWindows *job = (__bridge_transfer DHShareableWindows *)data;
    napi_value list = status == napi_ok ? shareableList(env, job->rows) : NULL;
    if (!list) napi_create_array(env, &list);
    if (list) napi_resolve_deferred(env, job->deferred, list);
    if (job->work) napi_delete_async_work(env, job->work);
}

/**
 * 提交独立的窗口枚举任务，不缓存其他应用的窗口标题。
 * @param env 当前 Node 环境。
 * @param info 无参调用信息。
 * @returns 本次窗口列表的 Promise，初始化失败时返回 undefined。
 */
static napi_value shareableWindows(napi_env env, napi_callback_info info) {
    (void)info;
    DHShareableWindows *job = [DHShareableWindows new];
    napi_value name, promise;
    if (napi_create_string_utf8(env, "DeskHub Shareable Windows", NAPI_AUTO_LENGTH, &name) ||
        napi_create_promise(env, &job->deferred, &promise)) return NULL;
    void *data = (__bridge_retained void *)job;
    if (napi_create_async_work(env, NULL, name, collectShareable, finishShareable, data, &job->work) ||
        napi_queue_async_work(env, job->work)) finishShareable(env, napi_cancelled, data);
    return promise;
}
