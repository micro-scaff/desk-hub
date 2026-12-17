/** 保留原图行数，搜索第二帧相对第一帧的向下位移。接缝不唯一时等待下一帧。 */
export default function findOffset(previous: Uint8Array, current: Uint8Array, skip: number, width = 64): number | undefined {
  const height = previous.length / width;

  if (current.length !== previous.length || height <= skip + 8) {
    return;
  }

  const minimum = Math.max(12, Math.ceil(height * 0.1));

  const limit = height - skip - minimum;

  let best = Infinity;

  let second = Infinity;

  let shift = 0;

  for (let dy = 0; dy <= limit; dy++) {

    // 快速滚动可能越过七成屏。短接缝只接受采样像素完全相同且有多处纵向变化的匹配。
    const short = dy > height * 0.7;

    // 不在纵向跳行，保留白底文档中的细线。误差累积超过整段容许值时提前结束比对。
    const count = (height - dy - skip) * Math.ceil((width - 4) / 2);

    const maximum = short ? 0 : Math.min(4, second) * count;

    let firstChange = height;

    let lastChange = 0;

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

        if (short && y > skip && Math.abs(value - current[start + x - width]) >= 10) {
          firstChange = Math.min(firstChange, y);
          lastChange = y;
        }
      }
    }

    if (dy === 0 && difference === 0) {
      return 0;
    }

    if (difference > maximum || lightest - darkest < 10 || (short && lastChange - firstChange < (height - dy - skip) / 4)) {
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
