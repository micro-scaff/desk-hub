/** 原画面部网格的遮挡、耳根重叠区和独立表情贴图。 */
import sharp from "sharp";

import eyesArt from "./eyes.mjs";
import orbits from "../face/orbits.json" with {type: "json"};
import edge from "../face/edge.mts";
import landmarks from "./landmarks.mjs";

/**
 * 生成羽化蒙版，头部全部图层使用同一原画坐标。
 * @param box 原画像素边界。
 * @param path 蒙版路径。
 * @param softness 过渡宽度。
 * @returns 灰度覆盖率。
 */
async function mask(box, path, softness) {
  const [
    x,
    y,
    w,
    h
  ] = box;

  const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><path fill="white" transform="translate(${-x},${-y})" d="${path}"/></svg>`;

  return sharp(Buffer.from(svg)).extractChannel(3).blur(softness).raw().toBuffer();
}

/**
 * 以双眼中心为基点，将同源五官拆为保留原始配准的子网格。
 * @param stage 成长阶段。
 * @param source 原画的像素读取器。
 * @param add 登记网格与离线贴图。
 * @returns {Promise<void>} 完成分层。
 */
export default async function face(stage, source, add) {
  const {
    center, crop, ears, rim, eyes, nose, mouth
  } = landmarks[stage];

  /**
   * 直接保留部件相对双眼中点的坐标，单位为十个原始像素。
   * @param id 层名。
   * @param rect 原图裁切框。
   * @param edit 每个像素的覆盖规则。
   * @param resolution 保留比例。
   * @returns {void} 无返回值。
   */
  function layer(id, rect, edit, resolution = 1) {
    const [
      x,
      y,
      w,
      h
    ] = rect;

    add(id, source(rect, edit), resolution, [
      (x - center[0]) / 10,
      (y - center[1]) / 10,
      w / 10,
      h / 10
    ]);
  }

  const skin = await mask(crop, rim, 11);

  const earMasks = await Promise.all(ears.map(e => {
    return mask(e, e[4], 9);
  }));

  for (const [
    i,
    ear
  ] of ears.entries()) {
    layer(`ear${i}`, ear.slice(0, 4), (rgba, x, y, index) => {
      rgba[3] *= earMasks[i][index] / 255;
    }, .79);
  }

  eyesArt(stage, source, add);
  const axes = orbits[stage].map(eye => {
    return {
      ...eye,
      cos: Math.cos(eye.angle),
      sin: Math.sin(eye.angle)
    };
  });

  // 用上下眼缘外侧的原画毛色填满眼眶，保留眼角之外的笔触。
  layer("face", crop, (rgba, x, y, index, read) => {
    rgba[3] *= skin[index] / 255;

    const dxMouth = x - mouth[0];

    const dyMouth = y - mouth[1] + dxMouth * .35;

    const lip = Math.hypot(dxMouth / (stage === 0 ? 49 : 39), (dyMouth - 5) / 20);

    if (lip < 1) {
      const base = read(Math.round(mouth[0] - 38 + dxMouth * .45), Math.round(mouth[1] - 5 + dyMouth * .5));

      for(let c = 0;c < 3;c++) {
        rgba[c] += (base[c] - rgba[c]) * Math.min(1, (1 - lip) * 3);
      }
    }

    for(const eye of axes) {
      const dx = x - eye.x;

      const dy = y - eye.y;

      const u = (dx * eye.cos + dy * eye.sin) / eye.rx;

      if(Math.abs(u) > 1.32) {
        continue;
      }

      const h = dy * eye.cos - dx * eye.sin;

      const pad = 11 + Math.min(1, Math.abs(u) ** 3) * 7;

      const a = edge(eye.top, u) - pad;

      const b = edge(eye.bottom, u) + pad;

      if(h <= a || h >= b) {
        continue;
      }

      const f = (h - a) / (b - a);

      const upper = read(Math.round(x - (a - h) * eye.sin), Math.round(y + (a - h) * eye.cos));

      const lower = read(Math.round(x - (b - h) * eye.sin), Math.round(y + (b - h) * eye.cos));

      const weight = Math.min(1, (1.32 - Math.abs(u)) * 3.65, (h - a) / 11, (b - h) / 11);

      for(let c = 0;c < 3;c++) {
        const fur = upper[c] * (1 - f) + lower[c] * f;

        rgba[c] += (fur - rgba[c]) * weight;
      }
    }
  }, .91);

  for (const [
    i,
    [
      ex,
      ey,
      w,
      h
    ]
  ] of eyes.entries()) {
    layer(`brow${i}`, [
      ex - Math.floor(w / 2),
      ey - Math.round(h * .97),
      w,
      Math.round(h * .42)
    ], (pixel, x, y) => {
      pixel[3] *= Math.max(0, 1 - Math.hypot((x - ex) * 2 / w, (y - ey + h * .74) * 5 / h));
    });
  }

  const [
    nx,
    ny,
    nw,
    nh
  ] = nose;

  layer("nose", [
    nx - nw / 2,
    ny - Math.floor(nh / 2),
    nw,
    nh
  ], (pixel, x, y) => {
    pixel[3] *= Math.min(1, Math.max(0, (.54 - Math.hypot((x - nx) / nw, (y - ny) / nh)) * 10));
  });
  layer("chin", [
    mouth[0] - 66,
    mouth[1] + 17,
    132,
    79
  ], (pixel, x, y) => {
    pixel[3] *= Math.max(0, Math.min(1, (1 - Math.hypot((x - mouth[0]) / 66, (y - mouth[1] - 56) / 39)) * 3));
  });
}
