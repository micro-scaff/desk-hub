/**
 * 贴图创建成功后由主进程接手记录。
 * @param png 贴图图片。
 * @param _action 贴图动作。
 * @param captured 是否来自本轮截图浮层。
 */
function recordOutput(png: Uint8Array, _action: "pin", captured = false): void {
  recordOutput.onPinned?.(png, captured);
}

recordOutput.onPinned = undefined as ((png: Uint8Array, captured: boolean) => void) | undefined;

recordOutput.onScroll = undefined as ((png: Uint8Array, path?: string) => Promise<void>) | undefined;

export default recordOutput;
