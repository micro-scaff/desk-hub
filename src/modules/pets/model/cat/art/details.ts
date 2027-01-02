/** 低分辨率仍需保持可读的胡须和接触阴影的覆盖图。 */
import sharp from "sharp";

import type TAdd from "./TAdd";

/**
 * 生成轮廓和阴影所需的抗锯齿网格纹理。
 * @param add 贴图登记函数。
 * @returns {void} 无返回值。
 */
export default function details(add: TAdd): void {
  const paths = [
    [
      "shade",
      256,
      80,
      "<defs><radialGradient id=\"v\"><stop stop-color=\"#52271c\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#663522\" stop-opacity=\"0\"/></radialGradient></defs><ellipse cx=\"128\" cy=\"40\" rx=\"128\" ry=\"40\" fill=\"url(#v)\"/>"
    ],
    [
      "whisker",
      238,
      120,
      "<g fill=\"none\" stroke=\"#fffff8\" stroke-width=\"2.4\"><path d=\"M1 19 Q139 -15 234 38\"/><path d=\"M1 35 Q145 2 221 82\"/><path d=\"M1 52 Q128 27 200 116\"/></g>"
    ],
    [
      "cheek",
      96,
      64,
      "<defs><radialGradient id=\"g\"><stop stop-color=\"#f56b59\"/><stop offset=\"1\" stop-color=\"#f56b59\" stop-opacity=\"0\"/></radialGradient></defs><ellipse cx=\"48\" cy=\"32\" rx=\"48\" ry=\"32\" fill=\"url(#g)\"/>"
    ]
  ] as const;

  for (const [
    id,
    w,
    h,
    path
  ] of paths) {
    add(id, sharp(Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${path}</svg>`)), 1);
  }
}
