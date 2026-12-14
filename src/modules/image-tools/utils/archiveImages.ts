import {
  canvasBytes
} from "@/shared/utils/image";
import type {
  IWatermark
} from "@/shared/utils/watermark";

import type {
  IAsset
} from "../types";
import markImage from "./markImage";

/** 文件名前缀保证同名原图也能同时保留，避免归档内出现路径或 Windows 保留字符。 */
function fileName(name: string, index: number): string {
  const base = name.
      replace(/\.[^.]+$/, "").
      replaceAll(/[<>:"/\\|?*]/g, "_").
      slice(0, 80);

  return `${String(index + 1).padStart(3, "0")}-${base || "图片"}.png`;
}

export default async function archiveImages(items: IAsset[], mark: IWatermark): Promise<Uint8Array> {
  const {
    zipSync
  } = await import("fflate");

  const files: Record<string, Uint8Array> = {};

  let total = 0;

  for (const [
    index,
    item
  ] of items.entries()) {
    // eslint-disable-next-line no-await-in-loop -- 大图逐张渲染和编码，降低内存占用。
    const canvas = await markImage(item, mark);

    // eslint-disable-next-line no-await-in-loop -- 只有编码完成才能回收这一张画布。
    const bytes = await canvasBytes(canvas);

    canvas.width = 0;
    total += bytes.byteLength;

    if (total > 120 * 1024 * 1024) {
      throw new Error("本批次输出超过 120 MB，请分批处理。");
    }

    files[fileName(item.name, index)] = bytes;
  }

  // PNG 已压缩，直接存储到 ZIP，避免二次压缩阻塞界面。
  return zipSync(files, {
    level: 0
  });
}
