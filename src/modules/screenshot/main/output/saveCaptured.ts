import {
  dialog
} from "electron";

import recordOutput from "./recordOutput";
import config from "./config";
import outputDirectory from "./outputDirectory";

/**
 * 为刚完成、尚未进入标注器的滚动成图执行自动保存，失败不丢弃采集结果。
 * @param png 已完成的截图，取消时为空。
 * @param scroll 是否为滚动成图，普通成图由输出流程处理。
 * @param signal 本轮截图的取消信号。
 * @returns 保存或错误提示已提交后的完成信号。
 */
export default async function saveCaptured(png: Uint8Array | undefined, scroll: boolean, signal: AbortSignal): Promise<void> {
  if (!png || !scroll || signal.aborted) {
    return;
  }

  let path: string | undefined;

  if (config.get().automatic.includes("capture")) {
    try {
      path = await outputDirectory.save(png);
    } catch {
      void dialog.showMessageBox({
        type: "warning",
        message: "滚动截图已完成，但自动保存失败",
        detail: "截图仍可在编辑器中使用。请在设置中检查保存目录与磁盘空间。"
      });
    }
  }

  if (!signal.aborted) {
    await recordOutput.onScroll?.(png, path);
  }
}
