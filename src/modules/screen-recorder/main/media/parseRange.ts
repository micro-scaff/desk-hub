interface IRange {
  start: number;
  end: number;
}

/**
 * 将播放器的单个字节范围转换为文件读取边界，兼容尾段和开放范围。
 * @param size 文件总字节数。
 * @param range 请求的范围头。
 * @returns 首尾均包含的字节位置，非法或越界请求返回空值。
 */
export default function parseRange(size: number, range?: string): IRange | undefined {
  if (!Number.isSafeInteger(size) || size < 1) {
    return;
  }

  if (!range) {
    return {
      start: 0,
      end: size - 1
    };
  }

  const match = (/^bytes=(\d*)-(\d*)$/u).exec(range.trim());

  if (!match || (!match[1] && !match[2])) {
    return;
  }

  const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]), 0);

  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;

  if (start > end || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
    return;
  }

  return {
    start,
    end
  };
}
