/** 在原有单次绘制缓冲中绑定动作视角、图集取样位置和局部着色。 */
import schema from "../../../species/config";
import type ICoat from "../../../renderer/avatar/types/ICoat";
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import actionColors from "../../appearance/actionColors";
import type IRollView from "../types/IRollView";
import type IPart from "../types/IPart";
import type layers from "./layers";
import relaxAction from "../actions/relaxAction";

type TManifest = ReturnType<typeof layers>;

interface IStyle {
  coat: ICoat;
  colors: Float32Array;
}

interface IRange {
  offset: number;
  count: number;
}

type TDraw = (index: number, range: IRange, part: IPart, style: IStyle, left: boolean) => void;

/**
 * 每只角色独立持有着色缓存。只有更换外观或首次展示新视角才需要求解颜色。
 * @param kind 角色种类。
 * @param vertices 与 PixiJS 和兼容渲染共享的顶点。
 * @param local 默认局部坐标和图集坐标。
 * @param manifest 本阶段图集清单。
 * @returns 将一个表面写入顶点缓冲的函数。
 */
export default function paintVertices(kind: IAvatarProps["kind"], vertices: Float32Array, local: number[], manifest: TManifest): TDraw {
  const defaults = schema.defaults(kind);

  const cache = new Map<IRollView | TManifest[number], Float32Array | undefined>();

  const previous = new Map<number, IRollView>();

  const asleep = new Set<number>();

  let palette: Float32Array | undefined;

  return (index, range, part, style, left) => {
    const surface = manifest[index];

    const {
      view, point, columns = 1, rows = 1
    } = part;

    const {
      offset, count
    } = range;

    const {
      colors, coat
    } = style;

    if (palette !== colors) {
      palette = colors;
      cache.clear();
      asleep.clear();
    }

    const opacity = Math.min(1, Math.max(0, part.alpha ?? 1));

    const slot = index * 4;

    const sample = view ?? surface;

    const moved = previous.get(index) !== view;

    if (moved) {
      if (view) {
        previous.set(index, view);
      } else {
        previous.delete(index);
      }
    }

    if (surface.action) {
      if (opacity > 0) {
        asleep.delete(index);

        if (!cache.has(sample)) {
          const base = colors.subarray(slot, slot + 3);

          cache.set(sample, actionColors(coat, defaults, sample, columns, rows, base));
        }
      } else {
        if (asleep.has(index)) {
          return;
        }

        asleep.add(index);
      }
    }

    const tint = opacity > 0 ? cache.get(sample) : undefined;

    const {
      box, frame
    } = sample;

    for (let i = offset; i < offset + count; i++) {
      const n = i * 8;

      const j = i - offset;

      let x = local[4 * i];

      let y = local[4 * i + 1];

      if (view || moved) {
        const u = j % (columns + 1) / columns;

        const v = Math.floor(j / (columns + 1)) / rows;

        x = box[0] + box[2] * u;
        y = box[1] + box[3] * v;

        if (moved) {
          vertices[n + 2] = (frame[0] + frame[2] * u) / 2048;
          vertices[n + 3] = (frame[1] + frame[3] * v) / 2048;
        }
      }

      if (opacity > 0) {
        const [
          px,
          py
        ] = point(x, y);

        vertices[n] = left && !surface.action ? 256 - px : px;
        vertices[n + 1] = py;
      } else {
        vertices[n] = 0;
        vertices[n + 1] = 0;
      }

      vertices[n + 4] = tint ? tint[3 * j] : colors[slot];
      vertices[n + 5] = tint ? tint[3 * j + 1] : colors[slot + 1];
      vertices[n + 6] = tint ? tint[3 * j + 2] : colors[slot + 2];
      vertices[n + 7] = opacity;
    }

    if (opacity && surface.action) {
      relaxAction(vertices, offset, columns, rows, box, left);
    }
  };
}
