/** 为刺猬与水豚投影短腿、着地脚掌和举到脸前的爪子。 */
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import legCurve from "../joints/legCurve";

/**
 * 固定支撑脚底，回摆时膝部先弯曲，蜷缩时把脚藏入背刺内。
 * @param parts 关节表。
 * @param p 全身姿势。
 * @param spiny 刺猬使用更短的四肢。
 * @returns {void} 无返回值。
 */
export default function legs(parts: Record<string, IPart>, p: Record<string, number>, spiny: boolean): void {
  const run = p.ParamRun;

  const active = run + p.ParamStretch;

  const tuck = p.ParamCurl ?? 0;

  const raised = Math.min(run, Math.max(0, (p.ParamLiftFL ?? 0) / (spiny ? 3.5 : 5) - run));

  for (const id of [
    "HR",
    "FR",
    "HL",
    "FL"
  ]) {
    const fore = id.startsWith("F");

    const side = id.endsWith("L") ? -1 : 1;

    const seat = 128 + side * (fore ? 25 : 63);

    // 行进时左右脚沿两条纵深不同的地线交替，伸展时再向两侧分开。
    const anchor = (fore ? 157 : 66) + side * (9 - 7 * run);

    const travel = p[`ParamStep${id}`] ?? 0;

    const x = seat * (1 - active) + (anchor + (fore ? 33 : -9) * p.ParamReach) * active + travel;

    // 转向时先收远侧后足。若近侧前足已经提起，就顺势迈过着地的另一足。
    const pass = fore ? (side === 1 ? run - raised : raised) * (1 - active) : 0;

    const fold = id === "HR" ? Math.sin(Math.PI * Math.sqrt(active)) ** 2 : 3 * pass;

    const lift = p[`ParamLift${id}`] ?? 0;

    const ground = 228 - (side === 1 ? 9 * p.ParamStretch + 5 * run : 0);

    const y = ground - (fore ? 0 : 8 * (1 - active)) - lift - 29 * fold;

    const socket = (fore ? 39 : -34) + side * (7 - 4 * run) - (spiny ? 8 : 0);

    // 肩髋跟随背部变形，避免只按固定屏幕高度起算导致伸展时脱节。
    const [
      hip,
      projected
    ] = parts.Base_Body.point((seat - 128) * (1 - active) + socket * active + .29 * travel, (fore ? 14 : 19) - 6 * p.ParamRest);

    const span = (spiny ? 43 : 49) + (fore ? 2 : 0) - (side === 1 ? 5 : 0);

    const curve = legCurve(fore, span, x - hip, y - projected + 13 * fold + .24 * lift, run, true);

    // 梳洗时掌心越过肩线，肩部留在下巴下方。手臂穿过水平线时避免旋转半圈。
    const grooming = p[`ParamPawFront${id}`] ?? 0;

    const high = y - curve.height + grooming * (19 + .24 * lift);

    const angle = (.55 + .32 * run) * Math.atan2(hip - x, y - high) * Math.max(0, 1 - 2 * grooming);

    const c = Math.cos(angle);

    const s = Math.sin(angle);

    const alpha = 1 - Math.min(1, tuck * 1.8 + (spiny ? 0 : p.ParamPlay));

    const size = (spiny ? .81 : 1) * (1 - (side === 1 ? .16 : .07) * run);

    const raisedPaw = grooming > .25;

    const leg: IPart = {
      rows: 7,
      alpha,
      depth: raisedPaw ? 1 : 0,
      point(u, v) {
        const t = Math.max(0, Math.min(1, v / 36));

        const bend = curve.bend(t) + Math.sin(Math.PI * t) * (fore ? -4 : 5) * (1 - t * .62) * (1 - run);

        const tangent = (v - 36 * t) * .73;

        const normal = u * size * (1 - .12 * t * active) + bend;

        return [
          hip + (x - hip) * t + normal * c - tangent * s,
          high + (y - high) * t + normal * s + tangent * c
        ];
      }
    };

    const foot = joint(undefined, x, y, p[`ParamTilt${id}`] ?? 0, size);

    const paw: IPart = {
      alpha,

      // 洗脸、挠痒时，先让举起的小臂经过脸前，再画掌心。
      depth: raisedPaw ? 2 : 0,
      point(u, v) {
        return foot(u, v + (11 - v) * .09 * (p[`ParamPressure${id}`] ?? 0));
      }
    };

    if (id === "FR") {
      parts.Base_LegFrontFR = {
        ...leg,
        alpha: alpha * (1 - active)
      };
      parts.ShinFrontFR = parts.Base_LegFrontFR;
      parts.Paws_FootFrontFR = {
        ...paw,
        alpha: alpha * (1 - active)
      };
      parts.DigitsFrontFR = parts.Paws_FootFrontFR;
      leg.alpha = alpha * active;
      paw.alpha = alpha * active;
    }

    parts[`Base_Leg${id}`] = leg;
    parts[`Shin${id}`] = leg;
    parts[`Paws_Foot${id}`] = paw;
    parts[`Digits${id}`] = paw;
  }
}
