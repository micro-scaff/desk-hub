/** 绑定图集与局部骨架，按角色外观生成可重复提交的网格。 */
import schema from "@/modules/pets/species/config";
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import palette from "../appearance/palette";
import type registry from "../registry";
import type IPart from "./IPart";
import layers from "./layers";
import orderLayers from "./orderLayers";
import parts from "./parts";

interface IRange {
  id: string;
  offset: number;
  count: number;
}

interface IRig {
  vertices: Float32Array<ArrayBuffer>;
  indices: Uint16Array<ArrayBuffer>;
  ranges: IRange[];
  update: (motion: Record<string, number>, coat: unknown, left: boolean, inspect?: (parts: Record<string, IPart>) => void) => boolean;
}

/**
 * 按图集顺序组装网格，一次生成拓扑和纹理坐标，动作更新时复用顶点缓冲。
 * @param kind 物种。
 * @param atlas 随应用打包的图集描述。
 * @param stage 成长阶段，模板管线忽略该值。
 * @param independent 独立模型提供的装配实现，模板制图无需加载独立模型。
 * @returns 合并后的网格和当前角色的姿态更新方法。
 */
export default function assemble(
    kind: IAvatarProps["kind"],
    atlas: unknown,
    stage: IAvatarProps["stage"],
    independent?: ReturnType<typeof registry>
): IRig {
  const model = independent ? independent.parts({}, stage) : parts(kind, {}, {});

  const manifest = layers(atlas, kind, model, independent ? stage : undefined);

  const local: number[] = [];

  const triangles: number[] = [];

  const starts: number[] | undefined = independent ? [] : undefined;

  const ranges = manifest.map(({
    id, box, frame
  }) => {
    const {
      columns = 1, rows = 1
    } = model[id];

    const offset = local.length / 4;

    starts?.push(triangles.length);

    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column <= columns; column++) {
        const u = column / columns;

        const v = row / rows;

        const a = local.length / 4;

        local.push(box[0] + box[2] * u, box[1] + box[3] * v, (frame[0] + frame[2] * u) / 2048, (frame[1] + frame[3] * v) / 2048);

        if (row < rows && column < columns) {
          const b = a + columns + 1;

          triangles.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }

    return {
      id,
      offset,
      count: local.length / 4 - offset
    };
  });

  const ids = ranges.map(range => {
    return range.id;
  });

  const vertices = new Float32Array(local.length * 2);

  const indices = new Uint16Array(triangles);

  const reorder = starts ? orderLayers(ids, starts, indices) : undefined;

  for (let i = 0; i < local.length; i += 4) {
    vertices[i * 2 + 2] = local[i + 2];
    vertices[i * 2 + 3] = local[i + 3];
  }

  /**
   * 将有效外观绑定到当前图集的专属色区，首次绘制与恢复默认时沿用预设。
   * @param coat 当前外观配置。
   * @returns 每层乘色和姿态所需的外观参数。
   */
  function appearance(coat?: unknown): ReturnType<typeof palette> {
    const current = schema.valid(coat) ? coat : schema.defaults(kind);

    return independent ? independent.palette(current, ids, stage) : palette(kind, current, ids);
  }

  let previous: unknown;

  let style = appearance();

  return {
    vertices,
    indices,
    ranges,

    /**
     * 计算本帧的顶点位置、透明度和颜色，避免重复创建网格。
     * @param motion 动作时钟采样的关节控制值。
     * @param coat 当前外观配置。
     * @param left 是否水平镜像。
     * @param inspect 可选的独立骨架调试回调。
     * @returns 图层次序发生变化、需向图形设备重新提交索引时返回真。
     */
    update(motion, coat, left, inspect) {
      if (coat !== previous) {
        previous = coat;
        style = appearance(coat);
      }

      const state = independent ? independent.parts({
        ...motion,
        ...style.parameters
      }, stage) : parts(kind, motion, style.parameters);

      const {
        colors
      } = style;

      for (const [
        index,
        {
          id, offset, count
        }
      ] of ranges.entries()) {
        const {
          alpha = 1, point
        } = state[id];

        const opacity = Math.min(1, Math.max(0, alpha));

        for (let i = offset; i < offset + count; i++) {
          const n = i * 8;

          if (opacity > 0) {
            const [
              x,
              y
            ] = point(local[4 * i], local[4 * i + 1]);

            vertices[n] = left ? 256 - x : x;
            vertices[n + 1] = y;
          } else {
            vertices[n] = 0;
            vertices[n + 1] = 0;
          }

          vertices[n + 4] = colors[index * 4];
          vertices[n + 5] = colors[index * 4 + 1];
          vertices[n + 6] = colors[index * 4 + 2];
          vertices[n + 7] = opacity;
        }
      }

      if (!reorder) {
        return false;
      }

      const changed = reorder(state);

      inspect?.(state);

      return changed;
    }
  };
}
