/** 图集内部排版，确保每张图层拥有独立的纹理边距。 */
import type IFrame from "../../../scripts/art/types/IFrame";
import type ITexture from "./ITexture";

/**
 * 以像素高度降序排列，检查留白和纹理溢出。
 * @param entries 已解码的图层。
 * @param size 图集边长。
 * @returns 带位置的图层。
 */
export default function pack(entries: ITexture[], size: number): (ITexture & IFrame)[] {
  const ordered = entries.toSorted((a, b) => {
    return b.height - a.height;
  });

  for (let scale = 1; scale > .55; scale -= .025) {
    const packed: (ITexture & IFrame)[] = [];

    let left = 9;

    let top = 9;

    let height = 0;

    for (const item of ordered) {
      const w = Math.floor(scale * item.width);

      const h = Math.floor(scale * item.height);

      if (left + w + 9 > size) {
        top += height + 18;
        left = 9;
        height = 0;
      }

      height = Math.max(height, h);
      packed.push({
        ...item,
        frame: [
          left,
          top,
          w,
          h
        ]
      });
      left += w + 18;
    }

    if (top + height + 9 <= size) {
      return packed;
    }
  }

  throw new Error("奶糖纹理超出画幅");
}
