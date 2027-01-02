/** 将虹膜与高光分别约束在眼睑的可见区间。 */
import type IPart from "./rig/IPart";
import joint from "./rig/joint";

/**
 * 保持眼睛的圆度，眨眼时将瞳孔与反光收在上下眼睑内。
 * @param parts 当前图层。
 * @param p 眼神、眨眼及睡眠参数。
 * @param face 头部正面关节。
 * @param separation 两眼之间的半距。
 * @returns {void} 无返回值。
 */
export default function eyes(parts: Record<string, IPart>, p: Record<string, number>, face: IPart["point"], separation: number): void {
  for (const side of [
    "L",
    "R"
  ]) {
    const sign = side === "L" ? -1 : 1;

    const far = Math.max(0, sign * p.ParamAngleX);

    const eye = joint(face, sign * (separation - 4 * far), 0, 0, 1 - 0.14 * far);

    const open = p[`ParamEye${side}Open`];

    const alpha = Math.min(1, open * 6);

    const rest = p.ParamRest;

    const lid = (x: number): number => {
      return (1 - open) * ((x * x / 30 - 1.5) * (1 - 2 * rest) + 5 * rest);
    };

    parts[`Lids${side}`] = {
      alpha,
      columns: 8,
      point(x, y) {
        return eye(x, lid(x) + open * y);
      }
    };
    const iris: IPart = {
      columns: 8,
      rows: 10,
      alpha,
      point(x, y) {
        const u = x + 1.8 * p.ParamEyeBallX;

        const v = y + 1.3 * p.ParamEyeBallY;

        const center = lid(u);

        return eye(u, Math.max(center - 17 * open, Math.min(center + 17 * open, v)));
      }
    };

    parts[`Eyes_Iris${side}`] = iris;
    parts[`Glint${side}`] = {
      ...iris,
      alpha: Math.max(0, Math.min(1, (open - .27) / .39))
    };
    parts[`Closed${side}`] = {
      columns: 8,
      alpha: 1 - Math.min(1, open * 3),
      point(x, y) {
        const flip = rest > 0.5;

        return eye(x, (flip ? 5 - y : y) + (rest - Number(flip)) * (8 - x * x / 15));
      }
    };
  }
}
