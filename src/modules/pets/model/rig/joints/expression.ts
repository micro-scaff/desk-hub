/** 在原画眼轴内投影视线和睑缘。眼睛、眼睑和下颌跟随颅骨。 */
import type IPart from "../types/IPart";
import type ISkin from "../types/ISkin";
import type ISurface from "../types/ISurface";

/**
 * 在椭圆中心移动视线，边缘保持固定。合眼时眼睑沿原画角度遮住整个眼球。
 * @param part 当前眼睛或口部。
 * @param skin 该年龄的特征点。
 * @param head 当前的头部变换。
 * @param motion 表情输入。
 * @param eyes 物种对双眼开合的覆盖值。
 * @returns 眼球、闭眼线或口腔的投影。
 */
export default function expression(part: ISurface, skin: ISkin, head: IPart["point"], motion: Record<string, number>, eyes?: number[]): IPart {
  const index = part.eye ?? part.lid ?? 0;

  const side = index ? "R" : "L";

  const lid = Math.max(0, Math.min(1, eyes?.[index] ?? motion[`ParamEye${side}Open`]));

  const [
    cx,
    cy,
    w,
    h,
    a
  ] = part.jaw ? skin.mouth : skin.eyes[index];

  const angle = (part.jaw ? h : a) * Math.PI / 180;

  const c = Math.cos(angle);

  const s = Math.sin(angle);

  const open = Math.min(1, Math.max(0, motion.ParamMouthOpenY));

  if (part.lid !== undefined) {
    return {
      point: head,
      alpha: Math.max(0, 1 - lid * 4)
    };
  }

  return {
    columns: 8,
    rows: 6,
    alpha: part.jaw ? open : Math.min(1, lid * 6),
    point(x, y) {
      const u = (x - cx) * c + (y - cy) * s;

      const v = (y - cy) * c - (x - cx) * s;

      if (part.jaw) {
        const drop = v * (.3 + open * .7) + open * w * .16;

        return head(cx + c * u - s * drop, cy + s * u + c * drop);
      }

      const kernel = Math.max(0, 1 - (u / w) ** 2 - (v / h) ** 2);

      const gaze = u + kernel * motion.ParamEyeBallX * w * .19;

      const edge = h * (.18 - .28 * (u / w) ** 2);

      const vertical = lid * (v + kernel * motion.ParamEyeBallY * h * .14) + (1 - lid) * edge;

      return head(cx + c * gaze - s * vertical, cy + s * gaze + c * vertical);
    }
  };
}
