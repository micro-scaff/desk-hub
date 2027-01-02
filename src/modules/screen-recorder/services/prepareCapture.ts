/**
 * 在采集开始前协调主窗口和悬浮控制条的状态。
 */
import type {
  IConfig
} from "../types";

/**
 * 请求主进程准备录制，仅在采集画面时等待主窗口隐藏完成。
 * @param options 录制配置。
 * @returns 桌面状态准备完成时结束。
 */
export default async function prepareCapture(options: IConfig):Promise<void> {
  const audioOnly = options.mode === "audio";

  await window.deskHub.recorder.prepare({
    sourceId: options.sourceId,
    region: options.region,
    clicks: options.clicks,
    keys: options.keys,
    pointer: options.highlight,
    hideExtras: options.hideExtras,
    hideBar: options.hideBar,
    audioOnly
  });

  if (!audioOnly) {
    await new Promise(resolve => {
      window.setTimeout(resolve, 220);
    });
  }
}
