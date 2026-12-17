// 从截图创建贴图成功后，原浮层会被回收，由主进程接手记录。
function recordOutput(png: Uint8Array, action: "pin"): void {
  recordOutput.onPinned?.(png, action);
}

recordOutput.onPinned = undefined as ((png: Uint8Array, action: "pin") => void) | undefined;

export default recordOutput;
