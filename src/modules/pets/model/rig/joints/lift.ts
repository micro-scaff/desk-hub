/** 悬空时整体移动身体的投影，保留地面上的道具和影子。 */
import type IPart from "../types/IPart";

/**
 * 将整组骨骼沿纵轴平移一次。
 * @param parts 当前帧投影。
 * @param offset 相对于着地姿态的纵向偏移量。
 * @param ground 保持原位的部件。
 * @returns 带有悬空位移的当前帧投影。
 */
export default function lift(parts: Record<string, IPart>, offset: number, ground: readonly string[]): Record<string, IPart> {
  if (offset) {
    for (const [
      id,
      part
    ] of Object.entries(parts)) {
      if (!ground.includes(id)) {
        parts[id] = {
          ...part,
          point(x, y) {
            const [
              u,
              v
            ] = part.point(x, y);

            return [
              u,
              v + offset
            ];
          }
        };
      }
    }
  }

  return parts;
}
