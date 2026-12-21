import type TCorners from "../types/TCorners";
import regionCorners from "./regionCorners";

/** 在不同照明阈值下独立搜索连通区域，避免把不相邻的桌面反光、杂物并入纸张。 */
export default function paperRegions(values: Uint8Array, width: number, height: number): TCorners[] {
  const histogram = new Uint32Array(256);

  for (const value of values) {
    histogram[value]++;
  }

  const levels = new Set([
    96,
    128,
    160,
    184,
    204,
    222,
    238
  ]);

  let bright = 0;

  for (let value = 255; value >= 128; value--) {
    bright += histogram[value];

    // 弱对比场景在纸张亮度附近再取两档，捕获浅色桌面上的窄亮度差。
    if (bright >= values.length * 0.08) {
      levels.add(value - 5);
      levels.add(value - 14);

      break;
    }
  }

  const minSize = Math.max(32, values.length * 0.07);

  const regions: TCorners[] = [];

  const mask = new Uint8Array(values.length);

  const queue = new Int32Array(values.length);

  let end = 0;

  function visit(index: number): void {
    if (mask[index] === 0) {
      return;
    }

    mask[index] = 0;
    queue[end++] = index;
  }

  function search(level: number, gradient = 0): void {
    let count = 0;

    for (let i = 0; i < mask.length; i++) {
      mask[i] = Number(values[i] >= level);

      if (gradient && mask[i] === 1) {
        const dx = values[i + 1] - values[i - 1];

        const dy = values[i + width] - values[i - width];

        mask[i] = Number(Math.max(Math.abs(dx), Math.abs(dy)) < gradient);
      }

      count += mask[i];
    }

    if (count < minSize || count > values.length * 0.99) {
      return;
    }

    for (let seed = 0; seed < values.length; seed++) {
      if (mask[seed] === 0) {
        continue;
      }

      end = 0;
      visit(seed);

      for (let i = 0; i < end; i++) {
        const index = queue[i];

        const x = index % width;

        if (x > 0) {
          visit(index - 1);
        }

        if (x + 1 < width) {
          visit(index + 1);
        }

        if (index >= width) {
          visit(index - width);
        }

        if (index + width < values.length) {
          visit(index + width);
        }
      }

      if (end >= minSize) {
        const corners = regionCorners(queue.subarray(0, end), width, height);

        if (corners) {
          regions.push(corners);
        }
      }
    }
  }

  for (const level of levels) {
    search(level);
  }

  // 纸张和桌面有相近的整体亮度时，沿局部边缘切断连通区域。
  search(96, 6);
  search(96, 24);

  return regions;
}
