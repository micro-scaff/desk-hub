/** 为可改变遮挡关系的独立骨架保留每层的原始三角形序列。 */
import type IPart from "../types/IPart";

/**
 * 仅在深度变化时排序，原位更新索引，不移动顶点、纹理坐标或染色区间。
 * @param ids 清单中各图层的原始顺序。
 * @param starts 每个图层首个三角形在索引缓冲区中的起始位置。
 * @param indices 加速与二维绘制共同持有的索引缓冲区。
 * @returns 给定本帧投影，返回是否实际改写了索引。
 */
export default function orderLayers(ids: string[], starts: number[], indices: Uint16Array): (parts: Record<string, IPart>) => boolean {
  const original = new Uint16Array(indices);

  const layers = ids.map((id, index) => {
    return {
      id,
      index,
      depth: 0,
      start: starts[index],
      source: original.subarray(starts[index], starts[index + 1])
    };
  });

  /**
   * 同一深度使用清单中的序号打破平局，使动作结束后能还原初始遮挡。
   * @param parts 已求解的当前姿态。
   * @returns 真实绘制顺序发生变化时返回真。
   */
  return parts => {
    let dirty = false;

    for (const layer of layers) {
      const depth = parts[layer.id].depth ?? 0;

      const value = Number.isFinite(depth) ? depth : 0;

      if (layer.depth !== value) {
        layer.depth = value;
        dirty = true;
      }
    }

    if (!dirty) {
      return false;
    }

    layers.sort((a, b) => {
      return a.depth - b.depth || a.index - b.index;
    });
    let offset = 0;

    let changed = false;

    for (const layer of layers) {
      if (layer.start !== offset) {
        indices.set(layer.source, offset);
        layer.start = offset;
        changed = true;
      }

      offset += layer.source.length;
    }

    return changed;
  };
}
