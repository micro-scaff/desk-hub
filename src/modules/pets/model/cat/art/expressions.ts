/** 单独提取口腔和犬齿，将唇峰展开成可弯曲的纹理带。 */
import type TSource from "./TSource";
import type TAdd from "./TAdd";

/**
 * 约束裁切边缘的羽化权重。
 * @param n 覆盖强度。
 * @returns 介于零和一之间的权重。
 */
function unit(n: number): number {
  return Math.max(0, Math.min(1, n));
}

/**
 * 读取补绘稿上的口鼻，所有层均以局部单位矩形绑定骨架。
 * @param source 透明表情部件表。
 * @param add 纹理登记函数。
 * @returns {void} 无返回值。
 */
export default function expressions(source: TSource, add: TAdd): void {

  // 取补绘稿自然闭合的睫缘和绒毛，以椭圆羽化隐去毛流尽头。
  add("resting", source([
    568,
    177,
    400,
    288
  ], (color, x, y) => {
    const t = Math.hypot((x - 768) / 200, (y - 315) / 137);

    const soft = unit((1 - t) * 3);

    color[3] *= soft * soft * (3 - 2 * soft);
  }), .68);
  add("mouth", source([
    199,
    1153,
    120,
    98
  ]), .96);
  add("canines", source([
    140,
    1144,
    244,
    74
  ], (color, _x, y) => {
    color[3] *= unit((color[1] - 87) / 66) * unit((y - 1144) / 30);
  }), .68);
  add("tongue", source([
    612,
    1136,
    293,
    289
  ], (color, _x, y) => {
    color[3] *= unit((y - 1141) / 34);
  }), .47);

  // 上唇两侧的胡须垫随鼻下沟展开，保留原画鼻尖。
  add("muzzle", source([
    69,
    680,
    390,
    184
  ], (color, x, y) => {
    const t = Math.abs(x - 264) / 195;

    const edge = 779 + 48 * Math.sin(Math.min(1, t * 1.5) * 1.57);

    const gap = unit((Math.abs(x - 264) - 15) / 50) + unit((y - 745) / 29);

    color[3] *= unit((edge - y) / 18) * unit((1 - t) * 3) * unit((y - 685) / 48) * unit(gap) * unit((color[1] - 130) / 58);
  }), .58);

  add("lip", source([
    123,
    754,
    282,
    53
  ], (color, x, y, _n, read) => {
    const t = Math.abs(x - 264) / 141;

    const seam = 778 + Math.round(48 * Math.sin(Math.min(1, t) * 1.57));

    color.set(read(x, seam + y - 780));
    color[3] = 255 * unit((246 - color[1]) / 115) * unit(1 - Math.abs(y - 780) / 26) * unit((1 - t) * 3.5);
    color[0] *= .67;
    color[1] *= .63;
    color[2] *= .69;
  }), .62);
}
