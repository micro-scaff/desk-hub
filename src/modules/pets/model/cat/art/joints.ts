/** 在分龄底稿中读取完整腿和足爪，覆盖关节的纹路在同一张纹理上保持连续。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type TSource from "./TSource";
import type TAdd from "./TAdd";

const frames = [
  {
    arm: [
      136,
      748,
      302,
      491
    ],
    thigh: [
      558,
      738,
      449,
      504
    ]
  },
  {
    arm: [
      162,
      684,
      319,
      555
    ],
    thigh: [
      569,
      678,
      411,
      562
    ]
  },
  {
    arm: [
      187,
      746,
      293,
      496
    ],
    thigh: [
      588,
      746,
      439,
      496
    ]
  }
] as const;

/**
 * 在肩胛和髋部渐入贴图，避免躯干上出现环状切边。
 * @param stage 成长阶段。
 * @param source 对应阶段的原画采样器。
 * @param add 纹理登记函数。
 * @returns {void} 无返回值。
 */
export default function joints(stage: IAvatarProps["stage"], source: TSource, add: TAdd): void {
  const regions = Object.entries(frames[stage]);

  for (const [
    id,
    box
  ] of regions) {

    /**
     * 为毛发和花纹叠层提供同一组透明度权重。
     * @param color 单个像素的颜色通道。
     * @param _x 原画横坐标，纵向渐变无需使用。
     * @param y 原画纵坐标。
     * @returns {void} 无返回值。
     */
    function blend(color: Uint8ClampedArray, _x: number, y: number): void {
      const v = (y - box[1]) / box[3];

      const t = Math.max(0, Math.min(1, (v - .026) / .23));

      color[3] *= t * t * (3 - 2 * t);
    }

    add(id, source(box, blend), .84);
    add(`${id}Ink`, source(box, (rgba, x, y) => {
      blend(rgba, x, y);
      rgba[3] *= Math.min(1, Math.max(0, (rgba[0] - rgba[1] - 36) / 88));
      rgba.fill(rgba[1], 0, 3);
    }), .59);
  }
}
