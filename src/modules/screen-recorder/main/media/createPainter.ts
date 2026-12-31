import type {
  WebContents
} from "electron";

import {
  writeFile
} from "node:fs/promises";

import type {
  ISubtitleStyle
} from "../../types";
import paintCaptions from "./paintCaptions";

/**
 * 用独立脚本世界绘制字幕，只将 JSON 编码后的数据交给固定渲染函数。
 * @param web 主窗口画布宿主。
 * @returns 负责生成透明图片的异步回调。
 */
export default function createPainter(web: WebContents) {
  return async (path: string, text: string, style: ISubtitleStyle, width: number, height: number): Promise<void> => {
    const args = JSON.stringify([
      text,
      style,
      width,
      height
    ]);

    const code = `(${paintCaptions.toString()})(...${args})`;

    const result = await web.executeJavaScriptInIsolatedWorld(1247, [
      {
        code
      }
    ]) as string;

    const prefix = "data:image/png;base64,";

    if (!result.startsWith(prefix)) {
      throw new Error("字幕画面生成失败，请降低画面尺寸后重试。");
    }

    // eslint-disable-next-line unicorn/prefer-uint8array-base64 -- Win7 下的 Node 16 缺少 Uint8Array.fromBase64。
    await writeFile(path, Buffer.from(result.slice(prefix.length), "base64"));
  };
}
