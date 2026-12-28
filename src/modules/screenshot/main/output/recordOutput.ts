/** 贴图创建成功后由主进程接手记录，标记是否来自本轮截图浮层。 */
function recordOutput(png: Uint8Array, _action: "pin", captured = false): void {
  recordOutput.onPinned?.(png, captured);
}

recordOutput.onPinned = undefined as ((png: Uint8Array, captured: boolean) => void) | undefined;

export default recordOutput;
