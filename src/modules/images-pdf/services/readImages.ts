/**
 * 验证图片转 PDF 的输入，并保留原始文件内容和已识别的编码类型。
 */
import type {
  IQueueItem
} from "@/shared/pdf/types";
import {
  readAsset
} from "@/shared/utils/image";

/**
 * 按文件顺序验证图片内容及尺寸，整批通过后才交给 PDF 队列。
 * @param files 本次选择或粘贴的图片。
 * @param signal 当前导入任务的取消信号。
 * @returns 每张图片对应一页的队列条目。
 */
export default async function readImages(files: File[], signal: AbortSignal): Promise<IQueueItem[]> {
  const items: IQueueItem[] = [];

  for (const file of files) {
    signal.throwIfAborted();
    // eslint-disable-next-line no-await-in-loop -- 逐张解码和释放，避免同时载入整批原图。
    const asset = await readAsset({
      blob: file,
      name: file.name
    }, signal);

    signal.throwIfAborted();
    items.push({
      id: asset.id,
      file: asset.blob instanceof File ? asset.blob : file,
      pages: 1
    });
  }

  return items;
}
