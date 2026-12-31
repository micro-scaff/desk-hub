import {
  dirname
} from "node:path";

import type {
  IDraft
} from "../../types";
import ffmpeg from "./ffmpeg";

/**
 * 从已录混音查找长静音，保留首尾各 150 毫秒，转场时不切掉辅音。
 * @param path 受限的原始录制路径。
 * @param minimum 最短静音秒数。
 * @returns 建议删除的原片区间，用户可在时间轴上撤销或修改。
 */
export default async function silences(path: string, minimum: number): Promise<IDraft["ranges"]> {
  if (!Number.isFinite(minimum) || minimum < 0.3 || minimum > 3600) {
    throw new Error("静音长度应在 0.3 秒和 1 小时之间。");
  }

  const log = await ffmpeg(dirname(path), [
    "-i",
    path,
    "-vn",
    "-af",
    `silencedetect=noise=-42dB:d=${minimum}`,
    "-f",
    "null",
    "-"
  ], true);

  const result: IDraft["ranges"] = [];

  let start: number | undefined;

  for (const match of log.matchAll(/silence_(start|end):\s*([\de+.-]+)/gu)) {
    const t = Number(match[2]);

    if (match[1] === "start") {
      start = t;
    } else if (start !== undefined && t - start > 0.3) {
      result.push({
        start: start + 0.15,
        end: t - 0.15
      });
      start = undefined;
    }
  }

  return result;
}
