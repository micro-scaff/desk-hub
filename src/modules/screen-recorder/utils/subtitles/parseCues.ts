import type {
  ICue
} from "../../types";

function seconds(stamp: string): number {
  if (!(/^(?:\d+:)?[0-5]\d:[0-5]\d(?:[,.]\d{1,3})?$/u).test(stamp)) {
    return NaN;
  }

  return stamp.replace(",", ".").split(":").reduce((total, part) => {
    return total * 60 + Number(part);
  }, 0);
}

/**
 * 解析带序号或标识符的 SRT、WebVTT，保留多行纯文本，忽略注释、错行与片外字幕。
 * @param content 从字幕文件读出的文本。
 * @param duration 原片时长，单位为秒。
 * @returns 按起点升序排列且限制在原片时长内的字幕。
 */
export default function parseCues(content: string, duration: number): ICue[] {
  const entries: ICue[] = [];

  const blocks = content.trim().replaceAll(/\r\n?/gu, "\n").split(/\n[\t ]*\n+/u);

  for (const block of blocks) {
    const lines = block.trim().split("\n");

    if ((/^(?:WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/u).test(lines[0])) {
      continue;
    }

    const index = lines[0].includes("-->") ? 0 : 1;

    const timing = lines[index]?.trim().match(/^(\S+)\s*-->\s*(\S+)/u);

    if (!timing) {
      continue;
    }

    const start = seconds(timing[1]);

    const end = Math.min(seconds(timing[2]), duration);

    const text = lines.slice(index + 1).join("\n").
        replaceAll(/<\/?(?:[biu]|[vc](?:[ .][^>]*)?|lang\b[^>]*|ruby|rt|font\b[^>]*)>/giu, "").
        replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&").trim();

    if (end > start && text) {
      entries.push({
        start,
        end,
        text
      });
    }
  }

  return entries.toSorted((a, b) => {
    return a.start - b.start;
  });
}
