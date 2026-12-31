import type {
  IDraft
} from "../../types";

function sum(terms: string[]): string {
  if (terms.length < 2) {
    return terms[0] ?? "0";
  }

  const half = Math.floor(terms.length / 2);

  // 平衡表达式避免大量静音剪切导致 FFmpeg 解析过深。
  return `(${sum(terms.slice(0, half))}+${sum(terms.slice(half))})`;
}

/**
 * 按原片时间轴保留多段，并同步扣减视频与音频被删除的时长。
 * @param ranges 需保留的秒数区间。
 * @param audio 是否生成音频滤镜。
 * @returns FFmpeg 滤镜字符串。
 */
export default function clipFilter(ranges: IDraft["ranges"], audio: boolean): string {
  if (!Array.isArray(ranges) || ranges.length === 0 || ranges.length > 500) {
    throw new Error("请保留 1 到 500 段有效素材。");
  }

  const use: string[] = [];

  const skip: string[] = [];

  let prev = 0;

  for (const {
    start, end
  } of ranges) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < prev || end <= start) {
      throw new Error("保留片段时间异常。");
    }

    use.push(`gte(t,${start.toFixed(6)})*lt(t,${end.toFixed(6)})`);

    if (start > prev) {
      skip.push(`gte(PTS*TB,${start.toFixed(6)})*${(start - prev).toFixed(6)}`);
    }

    prev = end;
  }

  const prefix = audio ? "a" : "";

  return `${prefix}select='${sum(use)}',${prefix}setpts='PTS-(${sum(skip)})/TB'${audio ? ",aresample=async=1:first_pts=0" : ""}`;
}
