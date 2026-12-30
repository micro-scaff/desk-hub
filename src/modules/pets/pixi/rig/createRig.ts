import schema from "@/shared/avatar/config";
import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import palette from "../appearance/palette";
import layers from "./layers";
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
  update: (motion: Record<string, number>, coat: unknown, left: boolean) => void;
}

/**
 * 按图集顺序组装网格，一次生成拓扑和纹理坐标，动作更新时复用顶点缓冲。
 * @param kind 物种。
 * @param atlas 随应用打包的图集描述。
 * @returns 合并后的网格和当前角色的姿态更新方法。
 */
export default function createRig(kind: IAvatarProps["kind"], atlas: unknown): IRig {
  const dog = kind === "dog";

  const model = parts(dog, {}, {});

  const manifest = layers(atlas, kind, model);

  const local: number[] = [];

  const triangles: number[] = [];

  const ranges = manifest.map(({
    id, box, frame
  }) => {
    const {
      columns = 1, rows = 1
    } = model[id];

    const offset = local.length / 4;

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

  for (let i = 0; i < local.length; i += 4) {
    vertices[i * 2 + 2] = local[i + 2];
    vertices[i * 2 + 3] = local[i + 3];
  }

  let previous: unknown;

  let style = palette(kind, schema.defaults(kind), ids);

  return {
    vertices,
    indices,
    ranges,
    update(motion, coat, left) {
      if (coat !== previous) {
        previous = coat;
        style = palette(kind, schema.valid(coat) ? coat : schema.defaults(kind), ids);
      }

      const state = parts(dog, motion, style.parameters);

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
    }
  };
}
