import type {
  IDraft
} from "../../types";

/**
 * 在原片时间轴上定位当前保留片段，遇到已剪去的区间时跳到下一段。
 * @param ranges 按起始时间排序的保留片段。
 * @param time 原片播放位置，单位为秒。
 * @returns 当前或下一个保留片段，播放结束时返回 undefined。
 */
export default function findPlaybackRange(ranges: IDraft["ranges"], time: number): IDraft["ranges"][number] | undefined {
  return ranges.find(range => {
    return range.end > time;
  });
}
