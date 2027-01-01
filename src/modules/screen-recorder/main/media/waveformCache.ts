/**
 * 仅缓存音轨的等距峰值，同一素材重复打开时共用分析任务。
 */
import {
  lstat
} from "node:fs/promises";

import type waveform from "./waveform";

/**
 * 按文件身份、内容版本和时间轴长度缓存最近的波形。每次查询仍需先通过录制索引校验。
 * @param analyze 解码音轨并生成峰值的函数。
 * @returns 命中相同版本时复用结果的波形查询函数。
 */
export default function waveformCache(analyze: typeof waveform): typeof waveform {
  const entries = new Map<string, Promise<number[]>>();

  /**
   * 只保留最近的十六条音轨，不缓存失败结果或音频数据。
   * @param file 已通过目录和轨道校验的文件路径。
   * @param duration 录制时长，单位秒。
   * @returns 对应时间轴的波形峰值。
   */
  return async function query(file, duration) {
    const stat = await lstat(file, {
      bigint: true
    });

    if (!stat.isFile()) {
      throw new Error("没有可用的音视频轨道。");
    }

    const key = `${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeNs}:${stat.ctimeNs}:${duration}:${file}`;

    const hit = entries.get(key);

    if (hit) {
      entries.delete(key);
      entries.set(key, hit);

      return hit;
    }

    const result = analyze(file, duration);

    entries.set(key, result);
    const oldest = entries.keys().next().value;

    if (entries.size > 16 && oldest !== undefined) {
      entries.delete(oldest);
    }

    try {
      return await result;
    } catch (error) {
      if (entries.get(key) === result) {
        entries.delete(key);
      }

      throw error;
    }
  };
}
