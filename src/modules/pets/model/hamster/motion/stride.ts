/** 仓鼠短步快跑和轮内奔跑，前脚与异侧后脚交替接力。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pet from "../definition";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pulse from "../../../utils/math/pulse";

/**
 * 着地脚抵消地面位移，轮内降低抬爪高度，颊囊随冲击轻轻回弹。
 * @param input 角色和路线时钟。
 * @param time 当前动作秒数。
 * @returns 躯干、四肢和头部的关节值。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const wheel = input.pose === "play";

  const t = time % 3.72;

  const brake = action === "stop" ? pulse(t, .48, .63, .68, 1) : 0;

  const dash = action === "start" ? pulse(t, .23, .63, 3.17, 3.72) : 1;

  const amount = action === "stop" ? 1 - pulse(t, .34, .74, 3.22, 3.72) : dash;

  const sneak = action === "stalk";

  const trot = action === "trot";

  const slow = action === "walk" || sneak;

  const pace = action === "stroll" ? .8 : 1;

  const speed = slow ? .6 : (trot ? 1.16 : pace);

  const {
    cycle, scale, angle
  } = gait(input, time * speed, {
    ...pet.motion,

    // 轮内按轮辐转角迈步，平地按脚掌露出长度收短步幅。
    stride: pet.motion.stride * (wheel ? 1 : .76 + .13 * (stage % 2))
  });

  const beat = Math.cos(2 * angle - (wheel ? 0 : .22 * Math.PI)) * amount;

  const frame: Record<string, number> = {
    ParamRun: amount,
    ParamJump: 0,
    ParamBob: 1.8 * beat + 3 * brake,
    ParamPitch: 1.7 * Math.sin(angle) * amount + 6 * brake,
    ParamHeadX: 1.1 * Math.sin(angle) * amount + 5 * brake,
    ParamHeadY: 2 * (amount + beat) + 4 * brake + (sneak ? 13 : 0),
    ParamAngleZ: 2 * beat,
    ParamAngleX: .8 * amount,
    ParamEyeBallX: .67,
    ParamEarL: .23 * Math.sin(angle - .57) * amount,
    ParamEarR: .19 * Math.sin(angle - .97) * amount,
    ParamPuff: .21 + .04 * stage + .11 * beat
  };

  const stride = action === "stroll" ? .81 : (slow ? .69 : 1);

  const order = Object.entries({
    FL: .5,
    FR: 0,
    HL: .11,
    HR: .61
  });

  for (const [
    id,
    delay
  ] of order) {
    const foot = step(cycle - delay, slow ? .67 : .55, input.gait ? scale : stride * scale);

    const height = id.endsWith("L") ? 18 : 12;

    frame[`ParamStep${id}`] = amount * foot.distance;
    frame[`ParamLift${id}`] = amount * foot.lift * (wheel ? 10 : height);
    frame[`ParamTilt${id}`] = amount * foot.tilt * (id.startsWith("F") ? 21 : 33);
    frame[`ParamPressure${id}`] = amount * foot.pressure;
  }

  return frame;
}
