import type config from "./config";

/**
 * 请求主窗口让出录制区域，待窗口管理器完成切换后开始写入画面。
 * @param options 录制配置。
 * @returns 桌面状态准备完成时结束。
 */
export default async function prepareCapture(options:ReturnType<typeof config>):Promise<void> {
  await window.deskHub.recorder.prepare({
    sourceId: options.sourceId,
    region: options.region,
    clicks: options.clicks,
    keys: options.keys,
    pointer: options.highlight,
    hideExtras: options.hideExtras,
    hideBar: options.hideBar,
    audioOnly: options.mode === "audio"
  });
  await new Promise(resolve => {
    window.setTimeout(resolve, 220);
  });
}
