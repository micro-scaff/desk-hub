/** 奶糖的四拍慢走、常步、潜行、对角小跑和后腿蹬地的双腾空奔跑。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import profiles from "../stages/profiles";
import pawPath from "./pawPath";
import rhythm from "./rhythm";
import strideChange from "./strideChange";
import launch from "./launch";

type TTravel = Parameters<typeof rhythm>[0] | "start" | "stop";

/**
 * 在最后一只脚离地与下一只脚接地之间抬高整体，两端位置和速度均回零。
 * @param phase 当前步相。
 * @param start 末掌离地的步相。
 * @param end 首掌接地的步相。
 * @returns 腾空高度权重。
 */
function airborne(phase: number, start: number, end: number): number {
  if (phase <= start || phase >= end) {
    return 0;
  }

  const t = (phase - start) / (end - start);

  return 16 * t ** 2 * (1 - t) ** 2;
}

/**
 * 前后足依次承重，脊柱和肩胛随支撑侧交替收展。尾尖比骨盆稍晚结束摆动。
 * @param p 当前关节参数。
 * @param input 实际路线与成长阶段。
 * @param time 动作内时间，单位为秒。
 * @param action 选中的步态。
 * @returns {void} 无返回值。
 */
export default function travel(p: Record<string, number>, input: IAvatarProps, time: number, action: TTravel): void {
  const {
    stage
  } = input;

  const spec = profiles[stage];

  const transition = action === "start" || action === "stop" ? strideChange(time, action === "stop") : undefined;

  const mode = action === "start" || action === "stop" ? "stroll" : action;

  const run = mode === "run";

  const trot = mode === "trot";

  const stalk = mode === "stalk";

  const gain = transition?.gain ?? 1;

  const route = input.paused || input.reduced ? undefined : input.gait;

  const beat = rhythm(mode, stage, transition?.elapsed ?? time, route?.phase());

  // 从后掌承重开始，第一步由靠近视线的前掌探出。
  if (transition) {
    beat.cycle += .965;
  }

  const t = beat.cycle - Math.floor(beat.cycle);

  const phase = t * Math.PI * 2;

  const wave = Math.sin(phase);

  const weight = Math.cos(2 * (phase + (run ? .46 : .15)));

  const reach = Math.cos(phase - 2.97);

  const {
    landing, timing
  } = beat;

  const first = run ? airborne(t, landing.HL + timing.stance, landing.FR) : 0;

  const second = run ? airborne(t, landing.FL + timing.stance, 1) : 0;

  const float = trot ? airborne(t % .5, timing.stance, .5) : 0;

  pawPath(p, beat, stage, gain);
  const frontLoad = p.ParamPressureFR + p.ParamPressureFL;

  const rearLoad = p.ParamPressureHR + p.ParamPressureHL;

  const diagonal = frontLoad - rearLoad;

  const roll = (run ? .67 * Math.sin(phase + .47) : (trot ? .14 * wave : .29 * diagonal)) * spec.spring;

  const compression = run ? -reach : (trot ? -.31 * weight : .13 * wave);

  const bounce = (run ? 4.8 : 3.25) * spec.spring;

  const sway = stalk ? .58 : 1;

  p.walk = gain;
  p.sprint = run ? gain : 0;
  p.low = stalk ? .95 + .04 * Math.cos(2 * phase) : 0;
  p.spine = compression * spec.extension * gain * sway;
  p.jump = (3.3 * first + 2.1 * second + .48 * float) * spec.spring;
  p.bob = run || trot ? -weight * bounce : .97 * Math.cos(4 * phase - .44) * sway * gain;
  p.front = -roll * 7 * sway;
  p.rear = roll * 6 * sway;
  p.balance = (run ? .5 * reach : wave) * gain * sway;
  p.headY = -.8 * p.bob - .22 * p.front + .65 * wave * gain * sway;
  p.tilt = (run ? 2.2 * wave : 1.4 * roll) * gain * sway;
  p.headX = gain * ((run ? 7 : 4) + 1.6 * wave * sway);
  p.yaw = (run ? .66 : .37) * gain;
  p.pitch = (stalk ? .36 : .16) * gain;
  p.gazeX = (run ? .76 : .53) * gain;
  p.gazeY = (stalk ? .44 : .12) * gain;
  p.earL += .22 * roll * gain - p.low * .21;
  p.earR += .22 * Math.cos(2 * phase - 1.63) * gain * sway - p.low * .17;
  p.tail = (.21 * Math.sin(phase - .23) - .39 * roll) * gain * sway;
  p.tip = .43 * Math.sin(phase - 1.1) * gain * sway;

  if (transition) {
    launch(p, transition.t, spec.spring);
  }
}
