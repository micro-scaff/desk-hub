import type Painter from "./Painter";

/**
 * 耳朵在脸后方以耳根为轴摆动，狗耳使用下垂轮廓。
 * @param p 当前绘制器。
 * @param cat 是否为猫咪模板。
 * @param twitch 耳朵转角。
 * @returns {void} 无返回值。
 */
function ears(p: Painter, cat: boolean, twitch: number): void {
  const {
    ctx, coat
  } = p;

  for (const side of [
    -1,
    1
  ]) {
    ctx.save();
    ctx.translate(50 * side, -38);
    ctx.scale(side, 1);
    ctx.rotate(twitch * (side > 0 ? 1 : -0.45));

    if (cat) {
      p.fur("M-36 4 Q14 -58 22 -42 Q31 -28 25 26Z");
      p.paint("M-16 -1 Q13 -37 16 -28 Q20 -16 17 9Z", "#f49e95", 2, "#bd7b6680");
    } else {
      p.paint("M-16 -2 C18 -62 68 11 49 60 Q29 80 9 29Z", coat.ink, 3);
      p.paint("M14 -17 Q51 -1 46 39 Q37 2 14 -17", "#ffecc747");
    }

    ctx.restore();
  }
}

/**
 * 尖耳或垂耳、饱满脸颊、眼睑、鼻口和腮红位于同一头部坐标系。
 * @param p 当前绘制器。
 * @param cat 是否为猫咪模板。
 * @param open 眼睛张开程度。
 * @param twitch 耳朵轻摆角度。
 * @returns {void} 无返回值。
 */
export default function drawHead(p: Painter, cat: boolean, open: number, twitch: number): void {
  const {
    ctx, coat
  } = p;

  ears(p, cat, twitch);

  const cheeks = coat.fluffy
    ? "Q89 12 91 22 L84 21 Q88 32 93 34 L78 37 C60 71 -58 72 -78 37 L-93 34 Q-88 32 -84 21 L-91 22 Q-89 12 -82 4"
    : "C98 80 -98 80 -82 4";

  p.fur(`M-82 4 C-80 -44 -44 -62 0 -62 S80 -44 82 4 ${cheeks}Z`, p.marks.head, () => {
    p.oval(8, 54, 65, 29, "#fff6e2ad");
  });

  ctx.save();
  ctx.translate(7, 4);

  for (const side of [
    -1,
    1
  ]) {
    ctx.save();
    ctx.translate(side * 35, 0);
    p.oval(side * 9, 17, 14, 6, "#ff8c8582");

    if (open < 0.17) {
      p.paint("M-10 3 Q0 -6 10 3", "transparent", 4, "#49302d");
    } else {
      ctx.scale(1, open);
      p.oval(0, 0, 10.4, 13.4, "#fff8e6", 1);
      p.oval(0, 0, 9.7, 12.7, coat.eyes);
      p.oval(0, -2, 8, 10, "#251920b8");
      p.oval(-3, -6, 3.3, 3.4, "#fff");
      p.oval(4, 4, 1.8, 1.8, "#fff5d9");
    }

    ctx.restore();
  }

  p.oval(-9, 19, 15, 13, "#fff6e5");
  p.oval(9, 19, 15, 13, "#fff6e5");
  p.paint("M-12 19 Q-8 26 0 18 Q8 26 12 19 M0 18 V12", "transparent", 2.8, "#613432");
  ctx.save();
  ctx.translate(0, 10);
  ctx.scale(cat ? 1 : 1.5, cat ? 1 : 1.4);
  p.paint("M-6 -1 C-10 -7 10 -7 6 -1 Q0 10 -6 -1", coat.nose, 1.5);
  p.oval(-2, -3, 2, 1, "#ffffffa0");
  ctx.restore();

  if (cat) {
    p.paint("M-62 16 L-88 10 M-64 24 L-85 26 M56 16 L77 10 M58 24 L77 26", "transparent", 2.1, "#673d39aa");
  }

  ctx.restore();
}
