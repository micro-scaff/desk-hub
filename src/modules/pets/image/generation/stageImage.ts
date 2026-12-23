import type IPhoto from "../types/IPhoto";

/**
 * 将上传内容交给主进程生成预览，取消后丢弃迟到的临时资源。
 * @param file 用户选择的本地图片。
 * @param signal 当前编辑任务的取消信号。
 * @param api 主进程提供的暂存和释放方法。
 * @returns 可编辑的图片槽位，取消时返回空。
 */
export default async function stageImage(file: File, signal: AbortSignal, api = window.deskHub.pets.avatars): Promise<IPhoto["slots"]["idle"]> {
  if (signal.aborted) {
    return;
  }

  if (file.size > 12 * 1024 ** 2) {
    throw new Error("图片超过大小限制");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  if (signal.aborted) {
    return;
  }

  const id = await api.stage(bytes);

  if (signal.aborted) {
    await api.discard(id);

    return;
  }

  return {
    id,
    scale: 1,
    x: 0,
    y: 0,
    circle: false
  };
}
