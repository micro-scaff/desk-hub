import {
  lstat,
  link,
  rename,
  rm
} from "node:fs/promises";
import {
  dirname
} from "node:path";
import {
  randomUUID
} from "node:crypto";

import ffmpeg from "./ffmpeg";

/**
 * 流式 WebM 缺少总时长和跳转索引，停止后仅重新封装，不重复编码。
 * @param path 已录制好的源文件。
 * @param recovery 是否正在尝试修复异常中断的媒体。
 * @returns 成功封装时的媒体时长（秒），失败则保留原文件。
 */
export default async function sealTrack(path: string, recovery: boolean): Promise<number> {
  const pending = `${path}-${randomUUID()}.webm`;

  try {
    const log = await ffmpeg(dirname(path), [
      "-progress",
      "pipe:2",
      "-xerror",
      "-i",
      path,
      "-map",
      "0",
      "-c",
      "copy",
      pending
    ]);

    const time = Number([
      ...log.matchAll(/out_time_[um]s=(\d+)/gu)
    ].at(-1)?.[1]) / 1_000_000;

    const size = await lstat(pending);

    if (time > 0 && size.size > 0) {
      if (recovery) {

        // 异常文件可能被解码器截断，修复时保留首次写入的原文件。
        await link(path, `${path}.backup`);
      }

      await rename(pending, path);

      return time;
    }
  } catch (error) {
    console.warn("录制索引生成失败，保留原片。", error);
  } finally {
    await rm(pending, {
      force: true
    });
  }

  return 0;
}
