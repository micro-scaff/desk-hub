/**
 * 保存单次取屏所需的内存，按显示器编号分发并行采集并校验每一帧。
 */
#pragma once
#import "macDisplays.h"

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
    DHDisplayLookup *lookup;
    napi_async_work work;
    napi_deferred deferred;
    napi_ref buffers;
    BOOL success;
}
@end
@implementation DHScreenRequest
@end

/**
 * 把系统像素按实际行距写入预留 BMP 头的缓冲区。
 * @param frame 已完成采集的单屏图像。
 * @returns 像素格式、尺寸正确且复制完成时返回 YES。
 */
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

/**
 * 等待本轮枚举并并行采集所有目标屏，排除窗口时始终重新获取系统窗口列表。
 * @param job 当前取屏请求。
 * @returns 所有目标屏均成功时返回 YES，失败后由上层整批回退。
 */
static BOOL collect(DHScreenRequest *job) API_AVAILABLE(macos(14.0)) {
    DHDisplayLookup *lookup = job->lookup;
    dispatch_time_t deadline = lookup ? lookup->deadline : captureDeadline();
    SCShareableContent *content = nil;
    if (lookup) {
        // 预枚举超时或失败后直接回退，不能重复枚举并重新计时。
        if (dispatch_group_wait(lookup->ready, deadline)) return NO;
        job->displays = lookup->displays;
    } else if (!job->displays) {
        content = contentForCapture(deadline);
        job->displays = [content.displays copy];
    }
    NSArray<SCDisplay *> *displays = job->displays;
    if (!displays.count) return NO;
    @synchronized([DHDisplayLookup class]) {
        // 枚举期间发生热插拔或唤醒时，不再对失效的屏幕发出像素请求。
        if (job->generation != generation) return NO;
    }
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
    return YES;
}
