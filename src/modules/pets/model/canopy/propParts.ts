import type IPart from "../rig/IPart";
import joint from "../rig/joint";

/**
 * 松果离手后旋转上抛再落回双掌。星星在前掌勾住后随手臂下拉，松手时回到树梢。
 * @param glider 是否为蜜袋鼯。
 * @param p 动作参数。
 * @param result 本帧图层。
 * @returns {void} 无返回值。
 */
export default function propParts(glider: boolean, p: Record<string, number>, result: Record<string, IPart>): void {
  const {
    ParamPlay: alpha, ParamBallX: travel, ParamBallY: lift
  } = p;

  if (glider) {
    result.Branch = {
      point: joint(undefined, 214, 236),
      alpha
    };
    const star = joint(undefined, 195 + travel, 79 + lift, travel * 2.8, .9);

    result.Star = {
      point: star,
      alpha
    };
    result.Twinkle = {
      point: star,
      alpha: alpha * p.ParamReach
    };
  } else {
    const center = 134 + travel;

    result.PineCone = {
      point: joint(undefined, center, 194 + p.ParamJump - lift, 360 * (p.ParamSpin ?? 0), .92),
      alpha
    };
    result.ConeShadow = {
      point: joint(undefined, center, 239, 0, 1 - .0042 * lift),
      alpha: alpha * (.8 - .005 * lift)
    };
  }
}
