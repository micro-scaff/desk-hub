/** 水豚四拍缓步，宽背先换重心，头部略微滞后。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pet from "../definition";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pulse from "../../../utils/math/pulse";

/**
 * 四掌按四分之一周期依次支撑，停步时肩背先下沉，耳朵后甩。
 * @param input 角色和路线时钟。
 * @param time 当前动作秒数。
 * @returns 躯干、四肢和头部的关节值。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const t = time % 4.56;

  const rise = action === "start" ? pulse(t, .34, 1.36, 3.61, 4.56) : 1;

  const rest = action === "stop" ? pulse(t, .62, 1.53, 3.47, 4.56) : 0;

  const move = rise - rest;

  const brake = action === "stop" ? pulse(t, .65, 1.33, 1.47, 1.84) : 0;

  const slow = action === "stalk" || action === "walk";

  const pace = action === "trot" ? 1.27 : (action === "stroll" ? .83 : 1);

  const {
    cycle, angle, scale
  } = gait(input, time * (slow ? .62 : pace), {
    ...pet.motion,

    // 伏卧幼崽仍以短促的蹬伸前进，成年坐姿先抬臀再将重量交给前掌。
    stride: pet.motion.stride * (stage === 1 ? 1 : .51 + .035 * stage)
  });

  const low = action === "stalk" ? 1 : 0;

  const frame: Record<string, number> = {
    ParamRun: move,
    ParamBob: 2.1 * Math.cos(2 * angle - .4) * move + 5 * brake,
    ParamPitch: 2 * Math.cos(2 * angle - .72) * move + 4 * low,
    ParamAngleX: .87 * move,
    ParamAngleZ: 2.4 * Math.sin(angle - .5) * move,
    ParamEyeBallX: .63,
    ParamEyeBallY: .71 * low,
    ParamHeadX: -(3.5 - stage * .5) * Math.sin(angle - .25) * move,
    ParamHeadY: 2 * Math.cos(angle - .7) * move + 4 * brake + 12 * low,
    ParamEarL: -.37 * brake + .19 * Math.sin(angle - .9),
    ParamEarR: .33 * brake - .18 * Math.sin(angle - .84)
  };

  const order = Object.entries({
    HL: -.25,
    FL: 0,
    HR: .25,
    FR: .5
  });

  for (const [
    id,
    delay
  ] of order) {
    const foot = step(cycle - delay, slow ? .72 : .62, slow && !input.gait ? scale * .78 : scale);

    frame[`ParamStep${id}`] = move * foot.distance;
    frame[`ParamLift${id}`] = move * (id.startsWith("F") ? 16 : 14) * foot.lift;
    frame[`ParamTilt${id}`] = 28 * move * foot.tilt;
    frame[`ParamPressure${id}`] = move * foot.pressure;
  }

  return frame;
}
