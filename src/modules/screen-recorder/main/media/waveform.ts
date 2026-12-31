import {
  dirname
} from "node:path";

import ffmpeg from "./ffmpeg";

/**
 * 将整个音轨流式降采样为固定数量的波形峰值，避免一次将长录音载入内存。
 * @param file 原始轨道。
 * @param duration 原片总时长，单位秒。
 * @returns 等距分布的一千组归一化峰值。
 */
export default async function waveform(file: string, duration: number): Promise<number[]> {
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("音轨长度无效。");
  }

  const width = 1000;

  const peaks: number[] = Array.from({
    length: width
  }, () => {
    return 0;
  });

  const samplesPerBar = 8000 * duration / width;

  let index = 0;

  await ffmpeg(dirname(file), [
    "-i",
    file,
    "-vn",
    "-ac",
    "1",
    "-ar",
    "8000",
    "-f",
    "u8",
    "pipe:1"
  ], false, data => {
    for (const sample of data) {
      const position = Math.floor(index++ / samplesPerBar);

      if (position >= width) {
        break;
      }

      peaks[position] = Math.max(peaks[position], Math.abs(sample - 128) / 128);
    }
  });

  return peaks;
}
