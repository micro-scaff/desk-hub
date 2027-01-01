/**
 * 逐张生成带水印的 PNG 并打包，文件名按导出时间依次递增。
 */
import createZip from "@/shared/utils/createZip";
import {
  encodeTemporaryCanvas
} from "@/shared/utils/image";
import imageFileName from "@/shared/utils/imageFileName";
import type {
  IWatermark
} from "@/shared/utils/watermark";
import type {
  IAsset
} from "@/shared/utils/image";

import markImage from "./markImage";

/**
 * 逐张渲染水印并按队列顺序打包。
 * @param items 原始图片队列。
 * @param mark 应用到所有图片的水印设置。
 * @returns 含全部 PNG 图片的 ZIP 字节。
 */
export default async function archiveImages(items: IAsset[], mark: IWatermark): Promise<Uint8Array> {
  const archive = await createZip();

  const names = new Set<string>();

  const start = new Date();

  let offset = 0;

  let total = 0;

  for (const item of items) {
    // eslint-disable-next-line no-await-in-loop -- 大图逐张渲染和编码，降低内存占用。
    const canvas = await markImage(item, mark);

    // eslint-disable-next-line no-await-in-loop -- 只有编码完成才能回收这一张画布。
    const bytes = await encodeTemporaryCanvas(canvas);

    total += bytes.byteLength;

    if (total > 120 * 1024 * 1024) {
      throw new Error("本批次输出超过 120 MB，请分批处理。");
    }

    // 夏令时结束后本地时间可能回拨，跳过归档中已有的文件名。
    let name: string;

    do {
      name = imageFileName("png", start, offset);
      offset += 1;
    } while (names.has(name));

    names.add(name);
    // eslint-disable-next-line no-await-in-loop -- 依次写入，避免同时保留整批 PNG 字节。
    await archive.add(name, bytes);
  }

  // PNG 已压缩，直接存储到 ZIP，避免二次压缩阻塞界面。
  return archive.finish();
}
