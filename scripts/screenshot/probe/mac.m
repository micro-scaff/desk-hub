// M0: operate only on a hidden, nonactivating panel and self-created events.
// Do not request permissions, start an event monitor, copy the desktop or post input.
#import <AppKit/AppKit.h>
#import <ApplicationServices/ApplicationServices.h>

static int failures = 0;

static void check(NSString *name, BOOL ok) {
    printf("%-31s %s\n", name.UTF8String, ok ? "PASS" : "FAIL");
    if (!ok) failures++;
}

// Keep alpha hit testing in image coordinates, independent of the panel's backing scale.
@interface SampleView : NSView
@property(nonatomic, strong) NSBitmapImageRep *mask;
@property(nonatomic) NSPoint dragStart;
@property(nonatomic) NSPoint dragEnd;
@property(nonatomic) BOOL dragAccepted;
@end

@implementation SampleView
- (NSView *)hitTest:(NSPoint)point {
    NSPoint local = [self convertPoint:point fromView:self.superview];
    if (!NSPointInRect(local, self.bounds)) return nil;
    NSInteger x = floor(local.x * self.mask.pixelsWide / NSWidth(self.bounds));
    NSInteger y = floor(local.y * self.mask.pixelsHigh / NSHeight(self.bounds));
    NSInteger offset = y * self.mask.bytesPerRow + 4 * x;
    return self.mask.bitmapData[offset + 3] > 0 ? self : nil;
}

- (void)mouseDown:(NSEvent *)event {
    self.dragAccepted = (event.modifierFlags & NSEventModifierFlagOption) != 0;
    self.dragStart = [self convertPoint:event.locationInWindow fromView:nil];
}

- (void)mouseDragged:(NSEvent *)event {
    if (self.dragAccepted) {
        self.dragEnd = [self convertPoint:event.locationInWindow fromView:nil];
    }
}
@end

static NSEvent *sampleMouse(NSWindow *panel, NSEventType type, NSPoint point, NSEventModifierFlags flags) {
    return [NSEvent mouseEventWithType:type location:point modifierFlags:flags
                            timestamp:1 windowNumber:panel.windowNumber context:nil
                          eventNumber:1 clickCount:1 pressure:1.0];
}

static void checkCursor(NSString *label, NSCursor *cursor) {
    NSImage *image = cursor.image;
    NSPoint spot = cursor.hotSpot;
    NSSize size = image.size;
    BOOL valid = image.isValid && size.width > 0 && size.height > 0 &&
                 spot.x >= 0 && spot.y >= 0 && spot.x < size.width && spot.y < size.height;
    printf("  %.1f x %.1f pt  hotspot (%.1f, %.1f)\n", size.width, size.height, spot.x, spot.y);
    check(label, valid);
}

int main(void) {
    @autoreleasepool {
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];

        printf("Preflight only, no permissions requested\n");
        printf("  screen=%d accessibility=%d listen=%d post=%d\n",
               CGPreflightScreenCaptureAccess(), AXIsProcessTrusted(),
               CGPreflightListenEventAccess(), CGPreflightPostEventAccess());

        NSPanel *panel = [[NSPanel alloc] initWithContentRect:NSMakeRect(50, 60, 300, 200)
             styleMask:NSWindowStyleMaskNonactivatingPanel | NSWindowStyleMaskBorderless
             backing:NSBackingStoreBuffered defer:NO];
        panel.releasedWhenClosed = NO;
        panel.opaque = NO;
        panel.backgroundColor = NSColor.clearColor;
        check(@"Hidden test window", !panel.visible && !panel.keyWindow && panel.windowNumber > 0);

        NSView *group = [[NSView alloc] initWithFrame:NSMakeRect(10, 20, 200, 80)];
        [group setAccessibilityElement:YES];
        [group setAccessibilityRole:NSAccessibilityGroupRole];
        [panel.contentView addSubview:group];
        NSButton *button = [NSButton buttonWithTitle:@"Test" target:nil action:nil];
        button.frame = NSMakeRect(20, 10, 100, 40);
        [group addSubview:button];
        NSRect local = [button convertRect:button.bounds toView:nil];
        NSRect global = [panel convertRectToScreen:local];
        // AppKit may expose the cell rather than the NSButton as the AX child.
        id<NSAccessibility> child = group.accessibilityChildren.firstObject;
        NSRect ax = child.accessibilityFrame;
        NSPoint center = NSMakePoint(NSMidX(global), NSMidY(global));
        NSPoint hit = [panel convertPointFromScreen:center];
        check(@"Window coordinate round trip", NSEqualRects([panel convertRectFromScreen:global], local));
        check(@"Local button hit", [panel.contentView hitTest:hit] == button);
        printf("  global=%s AX=%s\n", NSStringFromRect(global).UTF8String, NSStringFromRect(ax).UTF8String);
        printf("  child=%s parent=%s groupChildren=%lu role=%s\n",
               NSStringFromClass([(id)child class]).UTF8String,
               NSStringFromClass([child.accessibilityParent class]).UTF8String,
               (unsigned long)group.accessibilityChildren.count, child.accessibilityRole.UTF8String);
        // Native focus styling can extend AX bounds beyond the layout box.
        check(@"Accessible control bounds", NSPointInRect(center, ax) &&
              NSContainsRect(NSInsetRect(global, -2, -2), ax) &&
              NSContainsRect(NSInsetRect(ax, -2, -2), global));
        check(@"Accessible child and parent", child.accessibilityParent == group &&
              group.accessibilityChildren.count == 1 &&
              [child.accessibilityRole isEqual:NSAccessibilityButtonRole]);

        checkCursor(@"Arrow cursor", NSCursor.arrowCursor);
        checkCursor(@"I-beam cursor", NSCursor.IBeamCursor);
        checkCursor(@"Hand cursor", NSCursor.pointingHandCursor);

        SampleView *sample = [[SampleView alloc] initWithFrame:NSMakeRect(20, 100, 200, 80)];
        [panel.contentView addSubview:sample];
        sample.mask = [[NSBitmapImageRep alloc] initWithBitmapDataPlanes:NULL pixelsWide:2 pixelsHigh:1
                         bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO
                         colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
        sample.mask.bitmapData[3] = 0;
        sample.mask.bitmapData[7] = 255;
        check(@"Alpha mask hit and miss", ![sample hitTest:NSMakePoint(40, 120)] &&
              [sample hitTest:NSMakePoint(160, 120)] == sample);
        panel.ignoresMouseEvents = YES;
        check(@"Window ignores mouse events", panel.ignoresMouseEvents);
        panel.ignoresMouseEvents = NO;
        check(@"Window receives mouse events", !panel.ignoresMouseEvents);

        // Deliver to our sample view only. Nothing is posted to the system event stream.
        [sample mouseDown:sampleMouse(panel, NSEventTypeLeftMouseDown, NSMakePoint(130, 110), 0)];
        [sample mouseDragged:sampleMouse(panel, NSEventTypeLeftMouseDragged, NSMakePoint(180, 140), 0)];
        check(@"Unmodified drag ignored", NSEqualPoints(sample.dragEnd, NSZeroPoint));
        [sample mouseDown:sampleMouse(panel, NSEventTypeLeftMouseDown, NSMakePoint(130, 110), NSEventModifierFlagOption)];
        [sample mouseDragged:sampleMouse(panel, NSEventTypeLeftMouseDragged, NSMakePoint(180, 140), NSEventModifierFlagOption)];
        check(@"Synthetic option drag", NSEqualPoints(sample.dragStart, NSMakePoint(110, 10)) &&
              NSEqualPoints(sample.dragEnd, NSMakePoint(160, 40)));

        NSWindowCollectionBehavior across = NSWindowCollectionBehaviorCanJoinAllSpaces |
                                            NSWindowCollectionBehaviorFullScreenAuxiliary;
        panel.collectionBehavior = across;
        check(@"All-spaces flags", (panel.collectionBehavior & across) == across);
        panel.collectionBehavior = NSWindowCollectionBehaviorDefault;
        check(@"Reset spaces flags", !(panel.collectionBehavior & across));
        check(@"Still hidden", !panel.visible && !panel.keyWindow);
        [panel close];
        return failures ? 1 : 0;
    }
}
