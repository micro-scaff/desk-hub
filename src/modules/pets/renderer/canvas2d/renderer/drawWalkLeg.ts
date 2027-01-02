/** 按行走相位绘制单条腿的支撑与回摆。 */
import type walkCycle from "../../avatar/walkCycle";
import type Painter from "./Painter";

type TStep = ReturnType<ReturnType<typeof walkCycle>["step"]>;

function limb(x: number, y: number, fore: boolean, step: TStep): Path2D {
  const shape = new Path2D();

  // 以肩髋到踝部的连线为纵轴，沿法线量腿宽，伸腿时也保留踝部厚度。
  const angle = Math.atan2(x - 4, y - 12);

  const forward = Math.sin(angle);

  const down = Math.cos(angle);

  const elbow = (fore ? -1 : 1) * (6 + step.lift * 6);

  const length = Math.hypot(x - 4, y - 12);

  const point = (offset: number, height: number): [number, number] => {
    return [
      offset * down + height * forward,
      height * down - offset * forward
    ];
  };

  shape.moveTo(...point(-19, 0));
  shape.bezierCurveTo(...point(-19, -24), ...point(19, -24), ...point(19, 0));
  const wrist = fore ? 0 : -3 - 3 * step.lift;

  shape.bezierCurveTo(...point(20 + elbow, 12), ...point(15 + elbow, length * 0.37), ...point(14 + elbow * 0.55, length * 0.5));
  shape.bezierCurveTo(...point(12 + wrist, length * 0.72), ...point(10 + wrist, length * 0.76), ...point(11, length));
  shape.arc(x - 4, y - 12, 11, -angle, Math.PI - angle);
  shape.bezierCurveTo(...point(-11 + wrist, length * 0.81), ...point(-12 + wrist, length * 0.72), ...point(-14 + elbow * 0.55, length * 0.5));
  shape.bezierCurveTo(...point(-16 + elbow, length * 0.37), ...point(-20 + elbow, 12), ...point(-19, 0));
  shape.closePath();

  return shape;
}

/**
 * 以肩或髋为起点绘制一条腿，站立脚匀速向后，腾空脚沿弧线收回。
 * @param p 当前角色的绘制器。
 * @param fore 是否为前腿。
 * @param near 是否为靠近观察者的一侧。
 * @param top 肩髋相对地面的纵坐标。
 * @param step 跨步距离、离地高度、踝部摆角和承重程度。
 * @param run 侧身程度，转身时四肢逐步离开坐姿。
 * @returns {void} 无返回值。
 */
export default function drawWalkLeg(p: Painter, fore: boolean, near: boolean, top: number, step: TStep, run: number): void {
  const {
    ctx, coat
  } = p;

  const sitting = near ? (fore ? 146 : 104) : (fore ? 177 : 65);

  const standing = (fore ? 151 : 82) + (near ? 0 : 12);

  const origin = sitting + run * (standing - sitting);

  const floor = near ? 239 : 239 - 10 * run;

  const {
    lift, distance, tilt, pressure
  } = step;

  const x = distance + (fore ? 14 : -12) * run;

  const y = floor - top - lift * (fore ? 21 : 16);

  // 蹬地时以脚底为支点承重，离地后改为绕脚踝收趾、前探。
  const pad = new DOMMatrix();

  pad.translateSelf(x, y).scaleSelf(1 + 0.075 * pressure, 1 - 0.08 * pressure);
  pad.translateSelf(-4, -12).rotateSelf(tilt * 180 / Math.PI).translateSelf(4, 12);

  const shape = limb(x, y, fore, step);

  // 脚踝和掌面连成一个轮廓，避免抬脚时出现两道重叠描边。
  shape.addPath(p.path("M-15 -13 C-13 -27 16 -24 18 -10 Q19 -2 12 -1 Q7 1 4 -1 C-10 3 -17 -4 -15 -13Z"), pad);

  ctx.save();
  ctx.translate(origin, top);
  ctx.save();
  ctx.globalAlpha *= 1 - 0.78 * lift;
  p.glow(x, floor - top, 21 + 3 * pressure, 5 - 2 * lift, "#5d311b64");
  ctx.restore();
  p.fur(shape, "", () => {
    ctx.save();
    ctx.transform(pad.a, pad.b, pad.c, pad.d, pad.e, pad.f);

    if (coat.paws) {
      p.paint("M-23 -19 Q-14 -28 -8 -25 L-9 -28 Q-3 -28 1 -23 L1 -27 Q16 -28 20 -17 V4 H-24Z", coat.paws);
    }

    p.glow(0, -2, 23, 12, "#ce795047");
    p.glow(4, -15, 17, 13, "#fff7de87");
    p.paint("M-16 -10 Q-7 1 3 -5 Q8 -2 11 -5 Q15 -4 19 -9 V5 H-16Z", "#ab523632");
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
