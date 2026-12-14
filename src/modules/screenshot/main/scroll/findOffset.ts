/** 灰度缩略图保留原图行数。只搜索向下滚动，重叠过少或接缝不唯一时宁可暂不拼接。 */
export default function findOffset(previous: Uint8Array, current: Uint8Array, skip: number, width = 64): number | undefined {
  const height = previous.length / width;

  if (current.length !== previous.length || height <= skip + 8) {
    return;
  }

  const minimum = Math.max(12, Math.ceil(height * 0.1));

  const limit = Math.min(Math.floor(height * 0.7), height - skip - minimum);

  let best = Infinity;

  let second = Infinity;

  let shift = 0;

  for (let dy = 0; dy <= limit; dy++) {

    // 不在纵向跳行，保留白底文档中的细线。误差累积超过整段容许值时提前结束比对。
    const count = (height - dy - skip) * Math.ceil((width - 4) / 2);

    const maximum = Math.min(4, second) * count;

    let difference = 0;

    let darkest = 255;

    let lightest = 0;

    for (let y = skip; y < height - dy && difference <= maximum; y++) {
      const start = y * width;

      for (let x = 2; x < width - 2; x += 2) {
        const value = current[start + x];

        difference += Math.abs(value - previous[start + x + dy * width]);
        darkest = Math.min(darkest, value);
        lightest = Math.max(lightest, value);
      }
    }

    if (dy === 0 && difference === 0) {
      return 0;
    }

    if (difference > maximum || lightest - darkest < 10) {
      continue;
    }

    const score = difference / count;

    if (score < best) {
      second = best;
      best = score;
      shift = dy;
    } else {
      second = Math.min(second, score);
    }
  }

  // 多个位置的误差接近，常见于空白行或重复的表格行，等待下一帧再判断。
  if (!Number.isFinite(best) || (shift > 0 && second <= best * 1.1 + 0.01)) {
    return;
  }

  return shift;
}
