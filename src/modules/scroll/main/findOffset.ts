import localChange from "./localChange";

/**
 * 保留原图行数，在相邻帧之间搜索唯一可靠的纵向接缝。
 * @param previous 上次成功拼接的灰度样本。
 * @param current 本次待拼接的灰度样本。
 * @param skip 顶部需要跳过的遮挡行数。
 * @param width 每行采样的灰度值数量。
 * @returns 应追加的像素行数，接缝不可靠时返回 undefined。
 */
export default function findOffset(previous: Uint8Array, current: Uint8Array, skip: number, width = 64): number | undefined {
  const height = previous.length / width;

  if (current.length !== previous.length || height <= skip + 8) {
    return;
  }

  const visible = height - skip;

  const limit = visible - Math.max(12, Math.ceil(visible * 0.1));

  let best = Infinity;

  let second = Infinity;

  let shift = 0;

  // 优先验证半页，再搜索其余位移。仍要检查所有可能并列的候选，避免重复图案误拼。
  const half = Math.min(Math.round(height / 2), limit);

  for (let index = 0; index <= limit; index++) {
    const dy = index === 0 ? half : (index <= half ? index - 1 : index);

    // 按未被控制条挡住的高度判断剩余接缝，半页按原选区高度取整也能匹配。
    const short = dy > visible * 0.7;

    // 不在纵向跳行，保留白底文档中的细线。误差累积超过整段容许值时提前结束比对。
    const count = (visible - dy) * (width - 4);

    const maximum = Math.min(short ? 1 : 4, second, best * 1.1 + 0.01) * count;

    let firstChange = height;

    let lastChange = 0;

    let difference = 0;

    let darkest = 255;

    let lightest = 0;

    for (let y = skip; y < height - dy && difference <= maximum; y++) {
      const start = y * width;

      for (let x = 2; x < width - 2; x++) {
        const value = current[start + x];

        difference += Math.abs(value - previous[start + x + dy * width]);
        darkest = Math.min(darkest, value);
        lightest = Math.max(lightest, value);

        if (short && y > skip && Math.abs(value - current[start + x - width]) >= 10 &&
          Math.abs(previous[start + x + dy * width] - previous[start + x + (dy - 1) * width]) >= 10) {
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

    if (short && difference && !localChange(previous.subarray((skip + dy) * width), current.subarray(skip * width, (height - dy) * width), width)) {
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
