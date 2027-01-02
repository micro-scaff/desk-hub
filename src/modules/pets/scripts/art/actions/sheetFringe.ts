/** 扩展动作主体的边缘，合并断续细毛并计算各姿势的裁切边界。 */
import type ISheetMask from "../types/ISheetMask";
import type ISheetRegions from "../types/ISheetRegions";

/**
 * 从每个实体向外同时延展窄边。相邻角色的低透明度毛尖只归属最近的实体。
 * @param mask 标记轮廓时产生的连通域表。
 * @param width 画板宽度。
 * @param alpha 画板透明度。
 * @returns 每个像素的分件索引及各自的像素包围盒。
 */
export default function sheetFringe(mask: ISheetMask, width: number, alpha: Uint8Array): Omit<ISheetRegions, "counts"> {
  const {
    labels, queue
  } = mask;

  const ids = new Map<number, number>();

  const parts = mask.parts.map((part, index) => {
    ids.set(part.id, index + 1);

    return {
      ...part,
      left: width,
      right: 0,
      top: alpha.length,
      bottom: 0
    };
  });

  let end = 0;

  for (let i = 0; i < labels.length; i++) {
    labels[i] = ids.get(labels[i]) ?? 0;

    if (labels[i] !== 0) {
      queue[end++] = i;
    }
  }

  let limit = end;

  let depth = 0;

  for (let head = 0; head < end; head++) {
    if (head === limit) {
      depth++;
      limit = end;
    }

    const p = queue[head];

    const x = p % width;

    const y = Math.floor(p / width);

    const part = parts[labels[p] - 1];

    if (alpha[p] > 2) {
      part.left = Math.min(x, part.left);
      part.top = Math.min(y, part.top);
      part.right = Math.max(x, part.right);
      part.bottom = Math.max(y, part.bottom);
    }

    if (depth < 8) {
      enqueue(p - width, labels[p]);
      enqueue(p + width, labels[p]);

      if (x) {
        enqueue(p - 1, labels[p]);
      }

      if (x + 1 < width) {
        enqueue(p + 1, labels[p]);
      }
    }
  }

  /**
   * 邻接区域允许越过一两像素的空隙，以包含断续的绒毛和高光。
   * @param next 邻点的像素下标。
   * @param id 所属动作格。
   * @returns {void} 无返回值。
   */
  function enqueue(next: number, id: number): void {
    if (labels[next] !== 0) {
      return;
    }

    labels[next] = id;
    queue[end++] = next;
  }

  return {
    labels,
    parts
  };
}
