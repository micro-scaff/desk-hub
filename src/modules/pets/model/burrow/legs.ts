import type IPart from "../rig/IPart";
import joint from "../rig/joint";

/**
 * 固定支撑脚底，回摆时膝部先弯曲，蜷缩时把脚藏入背刺内。
 * @param parts 关节表。
 * @param p 全身姿势。
 * @param spiny 刺猬使用更短的四肢。
 * @returns {void} 无返回值。
 */
export default function legs(parts: Record<string, IPart>, p: Record<string, number>, spiny: boolean): void {
  const active = p.ParamRun + p.ParamStretch;

  const tuck = p.ParamCurl ?? 0;

  for (const id of [
    "HR",
    "FR",
    "HL",
    "FL"
  ]) {
    const fore = id.startsWith("F");

    const side = id.endsWith("L") ? -1 : 1;

    const seat = 128 + side * (fore ? 25 : 63);

    const anchor = (fore ? 157 : 66) + side * 9;

    const travel = p[`ParamStep${id}`] ?? 0;

    const x = seat * (1 - active) + (anchor + (fore ? 33 : -9) * p.ParamReach) * active + travel;

    // 远侧后足依身体转向收起，避免换面时从前腿上横穿。
    const fold = id === "HR" ? Math.sin(Math.PI * Math.sqrt(active)) ** 2 : 0;

    const lift = p[`ParamLift${id}`] ?? 0;

    const y = (fore ? 228 : 220) + (fore ? 0 : 8) * active - (side === 1 ? 9 * active : 0) - lift - 29 * fold;

    const socket = (fore ? 39 : -34) + side * 7 - (spiny ? 8 : 0);

    // 肩髋跟随背部变形，避免只按固定屏幕高度起算导致伸展时脱节。
    const [
      hip,
      projected
    ] = parts.Base_Body.point((seat - 128) * (1 - active) + socket * active + .19 * travel, (fore ? 14 : 19) - 6 * p.ParamRest);

    const high = projected - 13 * fold - .24 * lift;

    const angle = .55 * Math.atan2(hip - x, y - high);

    const c = Math.cos(angle);

    const s = Math.sin(angle);

    const alpha = 1 - Math.min(1, tuck * 1.8 + (p.ParamBath ?? 0));

    const size = spiny ? .81 : 1;

    const leg: IPart = {
      rows: 7,
      alpha,
      point(u, v) {
        const t = Math.max(0, Math.min(1, v / 36));

        const bend = Math.sin(Math.PI * t) * (fore ? -4 : 5) * (1 - t * .62);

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
