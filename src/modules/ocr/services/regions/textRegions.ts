import type {
  Region
} from "sharp";

/**
 * 从检测模型的得分图提取文字区域，原地清零已访问的像素。
 * @param scores 按行排列的文字得分，需要保留原始得分时传入副本。
 * @param width 得分图宽度，单位为像素。
 * @param height 得分图高度，单位为像素。
 * @returns 可供分行和裁剪的文字框列表。
 */
export default function textRegions(scores: Float32Array, width: number, height: number): Region[] {
  const regions: Region[] = [];

  // 所有连通区域复用同一个栈，避免大图递归搜索时调用栈溢出。
  const stack = new Uint32Array(scores.length);

  for (let seed = 0; seed < scores.length; seed++) {
    if (scores[seed] < 0.3) {
      continue;
    }

    let left = width;

    let right = 0;

    let top = height;

    let bottom = 0;

    let count = 0;

    let pending = 0;

    let score = 0;

    function visit(index: number): void {
      if (scores[index] < 0.3) {
        return;
      }

      score += scores[index];
      count++;
      scores[index] = 0;
      stack[pending++] = index;
    }

    visit(seed);

    while (pending > 0) {
      const index = stack[--pending];

      const x = index % width;

      const y = Math.floor(index / width);

      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);

      if (x > 0) {
        visit(index - 1);
      }

      if (x < width - 1) {
        visit(index + 1);
      }

      if (y > 0) {
        visit(index - width);
      }

      if (y < height - 1) {
        visit(index + width);
      }
    }

    const boxWidth = right - left + 1;

    const boxHeight = bottom - top + 1;

    if (count < 10 || score / count < 0.5 || Math.min(boxWidth, boxHeight) < 3) {
      continue;
    }

    // 得分图只覆盖文字内部。按面积与半周长之比补足笔画和留白，减少英文单词粘连。
    const padding = Math.round(boxWidth * boxHeight / (boxWidth + boxHeight));

    left = Math.max(0, left - padding);
    top = Math.max(0, top - padding);
    regions.push({
      left,
      top,
      width: Math.min(width, right + padding + 1) - left,
      height: Math.min(height, bottom + padding + 1) - top
    });
  }

  return regions;
}
