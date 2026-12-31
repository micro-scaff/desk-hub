import type {
  ICue
} from "../../types";

/**
 * 在播放头处分开时间与文字，播放头不在字幕中间时等分，保持完整 Unicode 码点。
 * @param cue 要拆开的字幕。
 * @param time 当前原片播放时间。
 * @returns 同一时间范围的前后两句。
 */
export default function splitCue(cue: ICue, time: number): [ICue, ICue] {
  const {
    start, end, text
  } = cue;

  const at = time > start + 0.01 && time < end - 0.01 ? time : (end + start) / 2;

  const points = [
    ...text
  ];

  const pos = Math.max(1, Math.min(points.length - 1, Math.round(points.length * (at - start) / (end - start))));

  return [
    {
      start,
      end: at,
      text: points.slice(0, pos).join("")
    },
    {
      start: at,
      end,
      text: points.slice(pos).join("")
    }
  ];
}
