// 仅请求指定应用的音频。通过标准输出发送单声道浮点采样，不处理屏幕像素。
#import <Foundation/Foundation.h>
#import <ScreenCaptureKit/ScreenCaptureKit.h>
#import <CoreMedia/CoreMedia.h>
#import <unistd.h>

API_AVAILABLE(macos(13.0))
@interface DeskAudio : NSObject <SCStreamOutput,SCStreamDelegate>
@property(nonatomic,strong) SCStream *stream;
@end

@implementation DeskAudio
- (void)stream:(SCStream *)stream didStopWithError:(NSError *)error {
    exit(2);
}
- (void)stream:(SCStream *)stream didOutputSampleBuffer:(CMSampleBufferRef)sample ofType:(SCStreamOutputType)type {
    if (type != SCStreamOutputTypeAudio || !CMSampleBufferDataIsReady(sample)) return;
    const AudioStreamBasicDescription *format = CMAudioFormatDescriptionGetStreamBasicDescription(CMSampleBufferGetFormatDescription(sample));
    if (!format || format->mChannelsPerFrame != 1 || format->mBitsPerChannel != 32 ||
        !(format->mFormatFlags & kAudioFormatFlagIsFloat)) return;
    CMBlockBufferRef block = NULL;
    AudioBufferList list;
    if (!CMSampleBufferGetAudioBufferListWithRetainedBlockBuffer(sample, NULL, &list, sizeof(list),
        NULL, NULL, 0, &block)) {
        fwrite(list.mBuffers[0].mData, 1, list.mBuffers[0].mDataByteSize, stdout);
        fflush(stdout);
        CFRelease(block);
    }
}
- (void)start:(CGWindowID)wid {
    [SCShareableContent getShareableContentExcludingDesktopWindows:YES onScreenWindowsOnly:NO
         completionHandler:^(SCShareableContent *content,NSError *error) {
        SCRunningApplication *app = nil;
        for (SCWindow *window in content.windows) {
            if (window.windowID == wid) app = window.owningApplication;
        }
        if (!app || !content.displays.count) exit(3);
        SCContentFilter *filter = [[SCContentFilter alloc] initWithDisplay:content.displays.firstObject
            includingApplications:@[app] exceptingWindows:@[]];
        SCStreamConfiguration *config = [SCStreamConfiguration new];
        config.width = 2;
        config.height = 2;
        config.minimumFrameInterval = CMTimeMake(1, 1);
        config.capturesAudio = YES;
        config.sampleRate = 48000;
        config.channelCount = 1;
        self.stream = [[SCStream alloc] initWithFilter:filter configuration:config delegate:self];
        if (![self.stream addStreamOutput:self type:SCStreamOutputTypeAudio
             sampleHandlerQueue:dispatch_queue_create("desk.audio", DISPATCH_QUEUE_SERIAL) error:nil]) exit(4);
        [self.stream startCaptureWithCompletionHandler:^(NSError *error) {
            if (error) exit(5);
            fprintf(stderr,"READY\n");
        }];
    }];
}
@end

int main(int argc, const char **argv) {
    if (argc != 2) return 1;
    if (@available(macOS 13.0, *)) {
        @autoreleasepool {
            DeskAudio *source = [DeskAudio new];
            [source start:(CGWindowID)strtoul(argv[1], NULL, 10)];
            dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY,0), ^{
                while (getchar() != EOF) {}
                exit(0);
            });
            dispatch_main();
        }
    }
    return 1;
}
