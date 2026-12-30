import type {
  IRect
} from "@/shared/utils/geometry";
import type {
  IAsset
} from "@/shared/utils/image";

import type IMontage from "../types/IMontage";

interface ILayout {
  width: number;
  height: number;
  boxes: IRect[];
}

/**
 * 计算每张图片的等比放置区域，纵向统一宽度，横向统一高度，网格内居中。
 * @param items 按拼接顺序提供的图片尺寸，已计入旋转。
 * @param options 排列方式、缩放比例、间距和网格列数。
 * @returns 最终画布尺寸及与输入图片一一对应的目标矩形。
 */
export default function layout(items: Pick<IAsset, "width" | "height">[], options: IMontage): ILayout {
  if (items.length === 0) {
    throw new Error("请先添加需要拼接的图片。");
  }

  const {
    gap, direction, scale
  } = options;

  const scaled = (n: number): number => {
    return Math.max(1, Math.round((n * scale) / 100));
  };

  const width = scaled(Math.max(...items.map(item => {
    return item.width;
  })));

  const height = scaled(Math.max(...items.map(item => {
    return item.height;
  })));

  const cols = Math.min(options.columns, items.length);

  let next = 0;

  const boxes = items.map(({
    width: w, height: h
  }, i) => {
    if (direction === "vertical") {
      const y = next;

      const rh = Math.max(1, Math.round((width * h) / w));

      next += rh + gap;

      return {
        x: 0,
        y,
        width,
        height: rh
      };
    }

    if (direction === "horizontal") {
      const x = next;

      const rw = Math.max(1, Math.round((height * w) / h));

      next += rw + gap;

      return {
        x,
        y: 0,
        width: rw,
        height
      };
    }

    const factor = Math.min(width / w, height / h);

    const rw = Math.max(1, Math.round(w * factor));

    const rh = Math.max(1, Math.round(h * factor));

    return {
      x: (i % cols) * (width + gap) + Math.floor((width - rw) / 2),
      y: Math.floor(i / cols) * (height + gap) + Math.floor((height - rh) / 2),
      width: rw,
      height: rh
    };
  });

  const grid = direction === "grid";

  return {
    width: grid ? (width + gap) * cols - gap : (direction === "horizontal" ? next - gap : width),
    height: grid ? (height + gap) * Math.ceil(items.length / cols) - gap : (direction === "vertical" ? next - gap : height),
    boxes
  };
}
