import type {
  IDraft
} from "../../types";
import formatTime from "../editor/formatTime";

/**
 * 按保留区间重新计算输出时间码，不改动原片字幕。跨剪切点的同一句仍然连贯。
 * @param draft 原片时间坐标下的字幕和保留片段。
 * @param draft.ranges 输出时保留的原片区间。
 * @param draft.cues 原片上的字幕。
 * @param format 外挂字幕格式或纯文本。
 * @returns UTF-8 字幕文本，无可见字幕时返回空字符串。
 */
export default function writeCues({
  ranges, cues
}: Pick<IDraft, "ranges" | "cues">, format: "srt" | "vtt" | "txt"): string {
  const parts: string[] = [];

  let duration = 0;

  const offsets = ranges.map(range => {
    const offset = duration;

    duration += range.end - range.start;

    return offset;
  });

  function outputTime(seconds: number): number {
    let first = 0;

    let last = ranges.length;

    while (first < last) {
      const mid = Math.floor((first + last) / 2);

      if (ranges[mid].end <= seconds) {
        first = mid + 1;
      } else {
        last = mid;
      }
    }

    return first === ranges.length ? duration : offsets[first] + Math.max(0, seconds - ranges[first].start);
  }

  for (const cue of cues) {
    const text = cue.text.trim().replaceAll(/\r?\n(?:[ \t]*\r?\n)+/gu, "\n");

    const start = formatTime(outputTime(cue.start));

    const end = formatTime(outputTime(cue.end));

    if (!text || start === end) {
      continue;
    }

    if (format === "txt") {
      parts.push(text);
    } else if (format === "srt") {
      parts.push(`${parts.length + 1}\n${start.replace(".", ",")} --> ${end.replace(".", ",")}\n${text}`);
    } else {
      const escaped = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

      parts.push(`${start} --> ${end}\n${escaped}`);
    }
  }

  if (parts.length === 0) {
    return "";
  }

  return `${(format === "vtt" ? "WEBVTT\n\n" : "") + parts.join(format === "txt" ? "\n" : "\n\n") }\n`;
}
