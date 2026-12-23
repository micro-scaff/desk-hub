import type Painter from "./Painter";

function limb(x: number, y: number, fore: boolean, bend: number): Path2D {
  const shape = new Path2D();

  // 以肩髋到踝部的连线为纵轴，沿法线量腿宽，伸腿时也保留踝部厚度。
  const angle = Math.atan2(x - 4, y - 12);

  const forward = Math.sin(angle);

  const down = Math.cos(angle);

  const elbow = (fore ? -1 : 1) * (8 + bend);

  const length = Math.hypot(x - 4, y - 12);

  const point = (offset: number, height: number): [number, number] => {
    return [
      offset * down + height * forward,
      height * down - offset * forward
    ];
  };

  shape.moveTo(...point(-19, 0));
  shape.bezierCurveTo(...point(-19, -24), ...point(19, -24), ...point(19, 0));
  shape.bezierCurveTo(...point(20 + elbow, 19), ...point(12 + elbow, length * 0.53), ...point(11, length));
  shape.arc(x - 4, y - 12, 11, -angle, Math.PI - angle);
  shape.bezierCurveTo(...point(-12 + elbow, length * 0.58), ...point(-20 + elbow, 19), ...point(-19, 0));
  shape.closePath();

  // 掌面相对地板水平，脚趾略比脚跟突出。
  shape.moveTo(x - 15, y - 13);
  shape.bezierCurveTo(x - 13, y - 27, x + 16, y - 24, x + 18, y - 10);
  shape.quadraticCurveTo(x + 19, y - 2, x + 12, y - 1);
  shape.quadraticCurveTo(x + 7, y + 1, x + 4, y - 1);
  shape.bezierCurveTo(x - 10, y + 3, x - 17, y - 4, x - 15, y - 13);
  shape.closePath();

  return shape;
}

/**
 * 以肩或髋为起点绘制一条腿，站立脚匀速向后，腾空脚沿弧线收回。
 * @param p 当前角色的绘制器。
 * @param fore 是否为前腿。
 * @param near 是否为靠近观察者的一侧。
 * @param top 肩髋相对地面的纵坐标。
 * @param distance 脚掌相对中立落点的水平距离。
 * @param lift 抬脚幅度，范围为 0 到 1。
 * @param run 侧身程度，转身时四肢逐步离开坐姿。
 * @returns {void} 无返回值。
 */
export default function drawWalkLeg(p: Painter, fore: boolean, near: boolean, top: number, distance: number, lift: number, run: number): void {
  const {
    ctx, coat
  } = p;

  const sitting = near ? (fore ? 146 : 104) : (fore ? 177 : 65);

  const standing = (fore ? 151 : 78) + (near ? 0 : 12);

  const origin = sitting + run * (standing - sitting);

  const floor = near ? 239 : 239 - 10 * run;

  const x = distance + (fore ? 14 : -15) * run;

  const y = floor - top - lift * (fore ? 19 : 14);

  const shape = limb(x, y, fore, lift * 6);

  ctx.save();
  ctx.translate(origin, top);
  p.glow(x, floor - top, 23, 5 - 2 * lift, lift > 0.4 ? "#5d311b27" : "#5d311b64");
  p.fur(shape, "", () => {
    ctx.save();
    ctx.translate(x, y);

    if (coat.paws) {
      p.paint("M-23 -19 Q-14 -28 -8 -25 L-9 -28 Q-3 -28 1 -23 L1 -27 Q16 -28 20 -17 V4 H-24Z", coat.paws);
    }

    p.glow(0, -2, 23, 12, "#ce795047");
    p.glow(4, -15, 17, 13, "#fff7de87");
    p.paint("M13 0 Q7 -3 11 -10 Q9 -4 15 -2 M3 1 Q-2 -4 3 -10 Q0 -5 6 0", "#9953439e");
    p.line("M2 -17 Q8 -17 11 -14", "#fffdf6b3", 1.7);
    ctx.restore();
    p.glow(x * 0.5 - 14, y * 0.5, 23, 39, "#92482c59");
    p.glow(1, 7, 19, 28, "#fff6c966");

    if (!near) {
      p.paint(shape, "#7f402f42");
    }
  }, 76, coat.base, p.wash(0, -5, 0, 44, "#93443200", "#894330ad", "#6f3525dd"));
  ctx.restore();
}
