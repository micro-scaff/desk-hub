import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import type TKind from "../TKind";

/**
 * 各脚独立落地，翼尖沿弧线挥动，企鹅滑行时向身后收脚。
 * @param kind 物种。
 * @param out 关节映射表。
 * @param p 当前帧的动作。
 * @param side 左右侧标识。
 * @param body 躯干关节。
 * @returns {void} 无返回值。
 */
export default function limbs(kind: TKind<"waddle">, out: Record<string, IPart>, p: Record<string, number>, side: string, body: IPart["point"]): void {
  const sign = side === "L" ? -1 : 1;

  const penguin = kind === "penguin";

  const chick = kind === "chick";

  const slide = p.ParamSlide ?? 0;

  const step = p[`ParamStep${side}`] ?? 0;

  const lift = p[`ParamLift${side}`] ?? 0;

  const tilt = p[`ParamTilt${side}`] ?? 0;

  const moving = Math.max(p.ParamRun, slide);

  const spacing = (chick ? 25 : 31) - (chick ? 7 : 9) * moving + 13 * p.ParamFeed;

  const toeX = 128 + sign * (spacing - 24 * slide) + step - 101 * slide;

  const depth = (sign === 1 ? -5 : 2) * p.ParamRun - (sign === 1 ? 27 : 0) * slide;

  const toeY = 226 + depth + Math.min(p.ParamJump, 0) - lift - (penguin ? 0 : 24) * p.ParamRest;

  const toe = joint(undefined, toeX, toeY, tilt * (1 - slide) + 67 * slide, 1 - .1 * p.ParamRun);

  // 胫骨上端随骨盆移动，底部跟随脚掌。以趾根为分界，落地时脚掌不跟着身体摆动。
  const [
    hipX,
    hipY
  ] = body(sign * (chick ? 17 : 22) - 35 * slide, 27 - 19 * slide);

  const [
    legX,
    legY
  ] = toe(0, -30);

  out[`Paws_Foot${side}`] = {
    columns: 4,
    rows: 7,
    point(x, y) {
      const link = Math.min(1, Math.max(0, (-y - 6) / 24));

      const [
        u,
        v
      ] = toe(x * (1 - .14 * moving) + 5 * p.ParamRun * (1 - link), y);

      return [
        u + (hipX - legX) * link,
        v + Math.min(8, hipY - legY) * link
      ];
    }
  };
  out[`Foot${side}`] = out[`Paws_Foot${side}`];

  const tap = sign === 1 ? p.ParamReach : 0;

  const open = (p.ParamWing ?? 0) + sign * (p.ParamFan ?? 0);

  const spread = sign * ((penguin ? 52 : 56) - 6 * p.ParamRun);

  const reach = open + tap * 21;

  const scale = 1 - .18 * p.ParamStretch - .13 * moving - .16 * slide - .22 * tap;

  const shoulder = spread - 2 * p.ParamRun + (21 - 21 * sign) * slide;

  const pivot = joint(body, shoulder, -21 + 4 * p.ParamRest + 10 * slide, -sign * reach + 7 * slide, scale);

  const wing: IPart = {
    columns: 5,
    rows: 8,
    point(u, v) {
      const w = (v / 75) ** 2;

      return pivot(sign * (u + 3 * p.ParamSpring * w - 6 * w * p.ParamRest), v * (1 + .049 * p.ParamGrow - .21 * p.ParamRest + .1 * tap));
    }
  };

  out[`Tip_Wing${side}`] = wing;
  out[`Quill${side}`] = wing;

  if (!penguin) {
    out[`Base_Cover${side}`] = wing;
  }
}
