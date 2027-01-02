/** 按尾根位置和摇摆角度绘制尾部。 */
import type Painter from "./Painter";

function outline(cat: boolean, fluffy: boolean, bend: number): Path2D {
  const shape = new Path2D();

  shape.moveTo(19, 26);
  shape.bezierCurveTo(-9, 46, -54, 36, -66, 8);

  if (fluffy) {
    shape.quadraticCurveTo(-73, 4, -67, -2);
    shape.lineTo(-71, -6);
    shape.quadraticCurveTo(-69, -11, -69, -18);
  } else {
    shape.quadraticCurveTo(-70, -4, -69, -18);
  }

  // 弯曲集中在尾梢，外缘沿尾根切线延伸，内缘逐渐收回到髋部。
  if (cat) {
    shape.bezierCurveTo(-76, -69, -28 + bend, -69 + 0.45 * bend, -30 + bend, -37 + 0.4 * bend);
    shape.quadraticCurveTo(-30 + bend, -30 + 0.4 * bend, -33 + 0.6 * bend, -23);
  } else {
    shape.bezierCurveTo(-69, -53, -48 + 0.4 * bend, -74, -27 + bend, -56 + 0.55 * bend);
    shape.quadraticCurveTo(-19 + bend, -49 + 0.55 * bend, -28 + bend, -43 + 0.45 * bend);
    shape.quadraticCurveTo(-24 + bend, -35 + 0.45 * bend, -33 + 0.6 * bend, -23);
  }

  shape.quadraticCurveTo(-40 + 0.36 * bend, 5, 17, 1);
  shape.closePath();

  return shape;
}

/**
 * 猫尾以长弧弯起，犬尾向外蓬松，尾根固定在后腿下方。
 * @param p 当前角色。
 * @param cat 是否绘制猫尾。
 * @param wag 尾部转动量。
 * @param tip 尾梢相对尾根的跟随量，正值时向身体勾回。
 * @returns {void} 无返回值。
 */
export default function drawTail(p: Painter, cat: boolean, wag: number, tip: number): void {
  const {
    ctx, coat
  } = p;

  ctx.save();
  ctx.rotate(wag * (cat ? 0.075 : 0.12));

  if (!cat) {
    ctx.scale(1, 0.81);
  }

  const bend = (cat ? 10 : 12) * tip;

  const shape = outline(cat, coat.fluffy, bend);

  p.fur(shape, p.marks.tail, () => {
    ctx.save();
    ctx.translate(0.45 * bend, 0.08 * bend);

    if (coat.tip) {
      p.paint("M-86 -74 H4 V-26 Q-33 -26 -39 -21 L-39 -25 Q-45 -24 -51 -19 L-51 -22 Q-64 -20 -77 -13Z", coat.tip);
    }

    p.glow(-58, -42, 22, 32, "#fff6cb8a");
    p.paint("M-47 -48 Q-64 -41 -61 -21 L-58 -25 Q-56 -32 -51 -34 Q-49 -39 -45 -40 L-50 -39Z", "#fffdf6aa");
    p.glow(-37, -31, 23, 16, "#a852352f");

    if (coat.fluffy) {
      p.line("M-61 -31 Q-58 -42 -50 -44 M-47 -45 L-44 -45 M-59 -24 L-62 -19", "#fffdf6c9", 1.5);
      p.paint("M-57 -14 Q-44 -26 -38 -26 L-41 -22 Q-33 -26 -28 -35 Q-32 -20 -46 -16 L-44 -20Z", "#ab59392e");
    }

    ctx.restore();
    p.paint("M-80 -62 H0 V42 H-80Z", p.wash(-63, -29, -20, 38, "#fff9dd24", "#d25d2227", "#78322558"));
    p.paint("M-66 -23 Q-64 16 -28 21 L-37 22 Q-17 31 9 25 L7 46 H-79 V-23Z", "#a04b282f");
    p.line("M-59 -9 Q-55 4 -45 10 M-56 -14 Q-55 -6 -50 -1 M-65 -30 Q-64 -40 -56 -43", "#fff4c469", 1.5);
    p.line(shape, "#81373120", 6.5);
    p.line(shape, "#ffbd974a", 1.2);
  }, 74);
  ctx.restore();
}
