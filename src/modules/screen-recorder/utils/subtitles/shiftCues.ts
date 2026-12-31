import type {
  ICue
} from "../../types";

/**
 * 批量校准字幕时码，允许首尾句部分越界并裁到画面边界，整句移出时拒绝操作。
 * @param cues 原始时间轴中的字幕。
 * @param offset 统一偏移的秒数，可为负值。
 * @param duration 原片总时长。
 * @returns 调整后的字幕；无法保留所有句子时返回空值。
 */
export default function shiftCues(cues: ICue[], offset:number, duration:number):ICue[] | undefined {
  const moved:ICue[] = [];

  for (const cue of cues) {
    const start = Math.max(cue.start + offset, 0);

    const end = Math.min(cue.end + offset, duration);

    if (!Number.isFinite(offset) || end - start < 0.001) {
      return;
    }

    moved.push({
      ...cue,
      start,
      end
    });
  }

  return moved;
}
