/** 按原画的眼眶裁切虹膜，瞳孔与水光随视线移动，闭眼由独立眼睑遮挡。 */
import type IPart from "../../rig/types/IPart";
import type skeleton from "../rig/skeleton";
import orbits from "./orbits.json" with {type: "json"};
import ease from "../../../utils/math/ease";
import features from "./features";
import edge from "./edge.mts";

/**
 * 将当前眼眶和上、下睑绑定到同一组原画控制点。
 * @param out 组装后的图层。
 * @param rig 当前面部姿态。
 * @param i 近眼为零，远眼为一。
 * @returns {void} 无返回值。
 */
export default function eyes(out: Record<string, IPart>, rig: ReturnType<typeof skeleton>, i: number): void {
  const {
    stage, p
  } = rig;

  const {
    x, y, rx, ry, angle, top, bottom
  } = orbits[stage][i];

  const [
    ox,
    oy
  ] = features[stage].origin;

  const cos = Math.cos(angle);

  const sin = Math.sin(angle);

  const open = Math.min(1, Math.max(0, i ? p.eyeL : p.eyeR));

  const gazeX = p.gazeX * .18 + p.walk * .046;

  const gazeY = p.gazeY * .11 + p.walk * .028;

  const alpha = ease((open - .125) / .18);

  const relaxed = ease((.32 - open) / .23);

  /**
   * 绕眼轴旋转，保留定稿近眼与远眼的不同透视。
   * @param u 眼轴上相对半径的横坐标。
   * @param h 与眼轴的垂直距离，单位为原画像素。
   * @returns 位于同一面部网格的世界坐标。
   */
  function project(u: number, h: number): [number, number] {
    return out.face.point((x - ox + u * rx * cos - h * sin) / 10, (y - oy + u * rx * sin + h * cos) / 10);
  }

  // 追视时只移动眼眶中央，固定眼头、眼尾和水线。闭眼不改变虹膜几何形状。
  const focus: IPart["point"] = (u, v) => {
    const t = (u - .5) * 2.5;

    const h = (v - .5) * 2.42 * ry;

    const hold = Math.max(0, 1 - t ** 4) * Math.max(0, 1 - (h / ry) ** 4);

    return project(t + gazeX * hold, h + gazeY * ry * hold);
  };

  const lens = {
    columns: 14,
    rows: 10,
    point: focus,
    alpha
  };

  out[`eye${i}`] = lens;
  out[`pupil${i}`] = lens;
  out[`glint${i}`] = lens;

  /**
   * 睁眼沿用本侧手绘轮廓，闭合时朝同一条随表情变化的弧线靠近。
   * @param t 相对眼角横坐标。
   * @param upper 是否为上睑。
   * @returns 局部纵轴的眼缘位置。
   */
  function bound(t: number, upper: boolean): number {
    const arch = Math.max(0, 1 - t * t);

    const slope = (stage === 2 ? -.21 : -.37) - angle;

    const rest = ry * ((.46 - .19 * p.blush) * arch - .1) + rx * t * slope * .82;

    // 睑缘必须收在原眼角以内，远眼斜度较大时尤其不能越过眼眶露出底图。
    const high = edge(top, t);

    const low = edge(bottom, t);

    const seam = Math.max(high, Math.min(low, rest));

    return seam + ((upper ? high : low) - seam) * open;
  }

  for (const upper of [
    false,
    true
  ]) {
    out[upper ? `upperLid${i}` : `lowerLid${i}`] = {
      columns: 20,
      rows: 3,
      alpha: 1 - .92 * ease(1 - open / .09),
      point(u, v) {
        const t = (u - .5) * 2.5;

        const base = edge(upper ? top : bottom, t);

        const inner = bound(t, upper) + (upper ? .65 : -.65);

        const outer = base + (upper ? -1 : 1) * (ry * .67 + 5);

        const s = upper ? 1 - v : v;

        return project(t, inner + (outer - inner) * s);
      }
    };
    out[upper ? `lid${i}` : `rim${i}`] = {
      columns: 20,
      rows: 2,
      alpha: upper ? 1 - relaxed : open * .72,
      point(u, v) {
        const t = (u - .5) * 2.5;

        const line = bound(t, upper) + (upper ? 1.65 : -1.3) * open;

        const width = (upper ? 9 : 7) * (1 - .43 * t * t);

        return project(t, line + (v - .5) * width);
      }
    };
  }

  out[`resting${i}`] = {
    columns: 10,
    rows: 6,
    alpha: relaxed,
    point(u, v) {
      const t = (u - .5) * 2.96 * (i ? -1 : 1);

      const slope = (stage === 2 ? -.19 : -.36) - angle;

      const h = (v - .47) * (1.22 * ry + rx * 1.04) + t * rx * slope * .72;

      const smile = (.07 - p.blush * .22) * (1 - t * t) * ry;

      return project(t, h + smile);
    }
  };
}
