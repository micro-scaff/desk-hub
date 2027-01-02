/** 刺猬小步探路，嗅到气味后鼻尖先下探，肩背跟着前压。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pet from "../definition";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pulse from "../../../utils/math/pulse";

/**
 * 左右错开半个周期，同侧后掌略早于前掌支撑。
 * @param input 角色和路线时钟。
 * @param time 当前动作秒数。
 * @returns 躯干、四肢和头部的关节值。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const t = time % 3.7;

  const start = action === "start" ? pulse(t, .39, .87, 3.13, 3.7) : 1;

  const stop = action === "stop" ? pulse(t, .38, .89, 3.2, 3.7) : 0;

  const active = start - stop;

  const quiet = action === "stalk";

  const pace = action === "walk" ? .65 : (action === "stroll" ? .86 : 1);

  const rate = quiet ? .46 : (action === "trot" ? 1.14 : pace);

  const {
    angle, cycle, scale
  } = gait(input, time * rate, {
    ...pet.motion,

    // 幼年以前足抱胸，成年探鼻时腹部贴近地面，两者都需更短的步幅。
    stride: pet.motion.stride * (stage === 1 ? .89 : .59 + .048 * stage)
  });

  const scent = .5 + .5 * Math.cos(angle / 3);

  const press = action === "start" ? pulse(t, .08, .37, .44, .8) : stop;

  const search = quiet ? .66 + .34 * scent : scent;

  const frame: Record<string, number> = {
    ParamRun: active,
    ParamBob: 1.4 * Math.cos(2 * angle - .4) * active + 2 * press,
    ParamPitch: 1.2 * Math.cos(2 * angle - .72) * active,
    ParamAngleX: (.87 + .07 * search) * active,
    ParamAngleZ: (1.6 * Math.sin(angle - .5) + 6 * search) * active + 3 * press,
    ParamEyeBallX: .63,
    ParamEyeBallY: .86 * search,
    ParamHeadX: (6 - stage) * search * active,
    ParamHeadY: (3 + 12 * search + Math.sin(2 * angle)) * active + 9 * press
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const offset = (id.endsWith("L") ? 0 : .5) - (fore ? 0 : .32);

    const foot = step(cycle - offset, quiet ? .71 : .59, quiet && !input.gait ? scale * .76 : scale);

    frame[`ParamStep${id}`] = active * foot.distance;
    frame[`ParamLift${id}`] = active * (fore ? 11.52 : 10.08) * foot.lift;
    frame[`ParamTilt${id}`] = 15 * active * foot.tilt;
    frame[`ParamPressure${id}`] = active * foot.pressure;
  }

  return frame;
}
