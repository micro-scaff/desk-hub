/**
 * 贴图创建成功后通知输出服务记录本次操作。
 * @param png 已创建贴图的 PNG 数据。
 * @param _action 本次输出的贴图动作标识。
 * @param captured 是否来自本轮截图浮层。
 * @returns {void} 无返回值。
 */
function recordOutput(png: Uint8Array, _action: "pin", captured = false): void {
  recordOutput.onPinned?.(png, captured);
}

/**
 * 输出服务初始化后注册的贴图归档回调。
 * @param png 已创建贴图的 PNG 数据。
 * @param captured 是否需要同时按截图操作归档。
 * @returns {void} 无返回值。
 */
recordOutput.onPinned = undefined as ((png: Uint8Array, captured: boolean) => void) | undefined;

export default recordOutput;
