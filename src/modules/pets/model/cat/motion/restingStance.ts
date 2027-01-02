/** 给基础表情提供分龄站姿和稳定的支点，按肩髋运动补偿接地脚的位置。 */
import type TCatAction from "../TCatAction";
import ease from "../../../utils/math/ease";
import pulse from "./pulse";
import stanceOffset from "./stanceOffset";

type TFrame = Record<string, number>;

/**
 * 幼猫由低伏开始，听到动静先探头再小幅伸掌，起伏中后脚不往前滑。
 * @param p 当前帧的姿态。
 * @param t 动作内时间，单位为秒。
 * @param idle 是否处于自主待机。
 * @param standing 是否需要完整站立。
 * @returns {void} 无返回值。
 */
function crouch(p: TFrame, t: number, idle: boolean, standing: boolean): void {
  const b = t % 6.9;

  const seek = idle ? pulse(b, .16, .85, 1.31, 2.3) : 0;

  const paw = idle ? pulse(b, .59, .98, 1.1, 1.51) : 0;

  p.lie = standing ? 0 : (idle ? .62 - .38 * seek - .25 * pulse(b, 3.61, 4.73, 5.58, 6.75) : .29);
  p.ParamStepFR = -12 - stanceOffset(p, "FR") + 7 * paw;
  p.ParamStepFL = 9 - stanceOffset(p, "FL");
  p.ParamStepHL = 3 - stanceOffset(p, "HL");
  p.ParamStepHR = -10 - stanceOffset(p, "HR");
  p.ParamLiftFR = 7 * paw;
  p.ParamTiltFR = 12 * paw;
  p.ParamPressureFL = .25 + .44 * seek;
  p.shift += 4 * seek;
  p.headX += 2 * seek;
  p.earL += .21 * seek;
}

/**
 * 成长期短暂保留定稿的悬爪，随后先落前掌，移重心后分两步收回近侧的脚。
 * @param p 当前帧的姿态。
 * @param t 动作内时间，单位为秒。
 * @param idle 是否需要播放定稿的开场动作。
 * @returns {void} 无返回值。
 */
function settle(p: TFrame, t: number, idle: boolean): void {
  const start = idle ? 1 - ease((t - .1) / .66) : 0;

  const tuck = idle ? ease((t - .86) / .46) : 1;

  const plant = idle ? ease((t - 1.35) / .45) : 1;

  const hind = tuck === 1 ? 0 : Math.sin(Math.PI * tuck);

  const fore = plant === 1 ? 0 : Math.sin(Math.PI * plant);

  const load = idle ? pulse(t, .55, .83, .9, 1.35) : 0;

  const reach = idle ? pulse(t % 10.6, 6.35, 6.79, 7.01, 7.45) : 0;

  const lift = start + .52 * reach;

  p.ParamLiftFL = 38 * lift;
  p.ParamStepFL = 17 + 13 * start + 11 * reach;
  p.ParamTiltFL = 33 * lift;
  p.ParamStepFR = 15 - 19 * plant;
  p.ParamLiftFR = 9 * fore ** 2;
  p.ParamTiltFR = 12 * fore;
  p.ParamStepHR = -31 + 20 * tuck;
  p.ParamStepHL = 4;
  p.ParamPressureFR = (.21 + .39 * lift) * (1 - fore);
  p.ParamPressureFL = .65 * load + .51 * fore;
  p.ParamLiftHR = 9 * hind ** 2;
  p.ParamTiltHR = 9 * hind;
  p.shift += 2 * load - 2 * reach - 1.5 * fore;
  p.front += 2.6 * load - 1.5 * reach - .86 * fore;
  p.tilt -= 2.5 * lift;
}

/**
 * 幼猫偏低，成长期保持活跃，成年猫坐稳后留出颈部俯仰余量。
 * @param p 当前帧参数。
 * @param action 要展示的表情。
 * @param stage 当前成长阶段。
 * @param t 本动作经过的秒数。
 * @returns {void} 无返回值。
 */
export default function restingStance(p: TFrame, action: TCatAction, stage: number, t: number): void {
  const idle = action === "idle";

  const standing = action === "breathe";

  if (stage === 0) {
    crouch(p, t, idle, standing);
  } else if (stage === 1) {
    settle(p, t, idle);
  } else if (!standing) {
    p.sit = 1;
    p.headY += 5.4;
    p.ParamPressureHR = .54;
    p.ParamPressureFR = .32;
    p.ParamPressureFL = .24;
  }
}
