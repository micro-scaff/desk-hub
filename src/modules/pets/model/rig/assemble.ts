/** 绑定图集与局部骨架，按角色外观生成可重复提交的网格。 */
import type ICoat from "../../renderer/avatar/types/ICoat";
import schema from "../../species/config";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type registry from "../registry";
import type IPart from "./types/IPart";
import layers from "./mesh/layers";
import projectActions from "./actions/projectActions";
import projectSkin from "./mesh/projectSkin";
import paintVertices from "./mesh/paintVertices";
import orderLayers from "./mesh/orderLayers";

interface IRange {
  id: string;
  offset: number;
  count: number;
}

interface IRig {
  vertices: Float32Array<ArrayBuffer>;
  indices: Uint16Array<ArrayBuffer>;
  ranges: IRange[];
  update: (motion: Record<string, number>, coat: unknown, left: boolean, inspect?: (parts: Record<string, IPart>) => void, airborne?: boolean) => boolean;
}

/**
 * 按图集顺序组装网格，一次生成拓扑和纹理坐标，动作更新时复用顶点缓冲。
 * @param kind 物种。
 * @param atlas 随应用打包的图集描述。
 * @param stage 成长阶段，用于校验物种图集。
 * @param independent 独立模型提供的装配实现。
 * @returns 合并后的网格和当前角色的姿态更新方法。
 */
export default function assemble(
    kind: IAvatarProps["kind"],
    atlas: unknown,
    stage: IAvatarProps["stage"],
    independent: ReturnType<typeof registry>
): IRig {
  const normal = projectSkin(independent, atlas, stage);

  const manifest = layers(atlas, kind, normal({}), stage);

  const project = projectActions(manifest, stage, independent, normal);

  const model = project({});

  const local: number[] = [];

  const triangles: number[] = [];

  const starts: number[] = [];

  const ranges = manifest.map(({
    id, box, frame
  }) => {
    const {
      columns = 1, rows = 1
    } = model[id];

    const offset = local.length / 4;

    starts.push(triangles.length);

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

  // 部分模型单独绘制每只爪子的接触投影。道具的投影不在此列。
  const shadows = ids.filter(id => {
    return id === "Shadow" || id === "shade" || id.endsWith("Shade");
  });

  const vertices = new Float32Array(local.length * 2);

  const indices = new Uint16Array(triangles);

  const draw = paintVertices(kind, vertices, local, manifest);

  const reorder = orderLayers(ids, starts, indices);

  for (let i = 0; i < local.length; i += 4) {
    vertices[i * 2 + 2] = local[i + 2];
    vertices[i * 2 + 3] = local[i + 3];
  }

  /**
   * 将有效外观绑定到当前图集的专属色区，首次绘制与恢复默认时沿用预设。
   * @param coat 当前外观配置。
   * @returns 每层乘色和姿态所需的外观参数。
   */
  function appearance(coat?: unknown): ReturnType<typeof independent.palette> & {coat: ICoat} {
    const current = schema.valid(coat) ? coat : schema.defaults(kind);

    return {
      coat: current,
      ...independent.palette(current, ids, stage, manifest)
    };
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
     * @param airborne 桌面是否在整体移动画幅模拟腾空。
     * @returns 图层次序发生变化、需向图形设备重新提交索引时返回真。
     */
    update(motion, coat, left, inspect, airborne) {
      if (coat !== previous) {
        previous = coat;
        style = appearance(coat);
      }

      const state = project({
        ...motion,
        ...style.parameters
      });

      if (airborne) {
        for (const id of shadows) {
          state[id] = {
            ...state[id],
            alpha: 0
          };
        }
      }

      for (const [
        index,
        range
      ] of ranges.entries()) {
        draw(index, range, state[range.id], style, left);
      }

      const changed = reorder(state);

      inspect?.(state);

      return changed;
    }
  };
}
