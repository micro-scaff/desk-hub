/** 从本阶段手绘定稿采样虹膜、瞳孔、反光、眼线及眼眶两侧的毛流。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import orbits from "../face/orbits.json" with {type: "json"};
import edge from "../face/edge.mts";
import type TSource from "./TSource";
import type TAdd from "./TAdd";

/**
 * 将纹理采样点转换为沿眼轴的高度和透明度权重。
 * @param v 贴图纵向归一化坐标。
 * @param a 上眼缘偏移量。
 * @param b 下眼缘偏移量。
 * @param t 沿眼角轴的相对位置。
 * @returns 相对眼轴的像素高度和透明度权重。
 */
type TEyeMap = (v: number, a: number, b: number, t: number) => [height: number, opacity: number];

/**
 * 限制纹理边缘混合的覆盖率。
 * @param x 混合强度。
 * @returns 零至一的权重。
 */
function ramp(x: number): number {
  const t = Math.min(1, Math.max(0, x));

  return t * t * (3 - 2 * t);
}

/**
 * 沿原画眼角轴展开各眼独立的眼睑，保留虹膜与反光的原始配准。
 * @param stage 模型阶段。
 * @param source 分龄定稿的像素采样器。
 * @param add 注册独立纹理的回调。
 * @returns {void} 无返回值。
 */
export default function eyes(stage: IAvatarProps["stage"], source: TSource, add: TAdd): void {
  const regions = orbits[stage].entries();

  for (const [
    side,
    orb
  ] of regions) {
    const {
      x, y, rx, ry, angle, top, bottom
    } = orb;

    const cos = Math.cos(angle);

    const sin = Math.sin(angle);

    /**
     * 从原画旋转采样，左右眼分别保留原有的不对称视角。
     * @param key 图层前缀。
     * @param height 输出图层高度。
     * @param map 眼眶坐标与透明度规则。
     * @returns {void} 无返回值。
     */
    function texture(key: string, height: number, map: TEyeMap): void {
      const width = 240;

      add(`${key}${side}`, source([
        0,
        0,
        width,
        height
      ], (color, i, j, _n, read) => {
        const t = ((i + .5) / width - .5) * 2.5;

        const v = (j + .5) / height;

        const a = edge(top, t);

        const b = edge(bottom, t);

        const [
          h,
          weight
        ] = map(v, a, b, t);

        const px = x + t * rx * cos - h * sin;

        const py = y + t * rx * sin + h * cos;

        const left = Math.floor(px);

        const upper = Math.floor(py);

        const du = px - left;

        const dv = py - upper;

        const p = read(left, upper);

        const q = read(left + 1, upper);

        const r = read(left, upper + 1);

        const s = read(left + 1, upper + 1);

        for (let c = 0; c < 3; c++) {
          color[c] = ((1 - du) * p[c] + du * q[c]) * (1 - dv) + ((1 - du) * r[c] + du * s[c]) * dv;
        }

        const [
          red,
          green,
          blue
        ] = color;

        const white = ramp((blue - 72) / 55) * ramp((green - 76) / 40) * ramp((74 - red + blue) / 46);

        const iris = ramp((green - blue - 9) / 22) * ramp((green - red * .57) / 19) * ramp((green - 54) / 32);

        let opacity = weight * ramp((1.17 - Math.abs(t)) / .17);

        if (key === "pupil") {

          // 单独保留瞳孔亮度和原画高光，淡化虹膜之外的橘色漫反射。
          const shadow = .52 * (1 - white);

          color[0] += (green - red) * shadow;
          color[2] += (green - blue) * shadow;
          opacity *= 1 - iris;
        } else if (key === "glint") {
          opacity *= white;
        }

        color[3] = 255 * opacity;
      }), .76);
    }

    for (const key of [
      "eye",
      "pupil",
      "glint"
    ]) {
      texture(key, 160, (v, a, b, t) => {
        const h = (v - .5) * 2.42 * ry;

        return [
          h,
          ramp((h - a + 2) / 2) * ramp((b + 2 - h) / 2) * ramp((1.04 - Math.abs(t)) * 19)
        ];
      });
    }

    for (const upper of [
      true,
      false
    ]) {
      texture(upper ? "upperLid" : "lowerLid", 90, (v, a, b, t) => {
        const outside = upper ? 1 - v : v;

        const delta = 7 + outside * ry * .67 + Math.max(0, Math.abs(t) - .62) * 14;

        const yEdge = upper ? a - delta : b + delta;

        const distance = Math.hypot(t * .77, outside);

        return [
          yEdge,
          ramp((1.01 - distance) / .34)
        ];
      });
      texture(upper ? "lid" : "rim", 32, (v, a, b, t) => {
        const offset = (v - .5) * 9;

        const yEdge = (upper ? a + 2 : b - 1.3) + offset;

        const taper = ramp((1.03 - Math.abs(t)) / .29);

        return [
          yEdge,
          taper * ramp((.5 - Math.abs(v - .5)) / .29)
        ];
      });
    }
  }
}
