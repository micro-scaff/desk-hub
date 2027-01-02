/** 在路线变化时维持支撑脚的地面落点。 */
import type IAvatarProps from "../types/avatar/IAvatarProps";
import ease from "../utils/math/ease";

type TFrame = Record<string, number>;
type TGait = IAvatarProps["gait"];

const feet = [
  "FL",
  "FR",
  "HL",
  "HR",
  "L",
  "R"
];

/**
 * 创建独立的落脚跟踪器。按路线投影步幅，改道时让支撑脚留在原位，抬起后才迈向新方向。
 * @returns 依据本帧关节、路线与帧间秒数修正落脚位置的函数。
 */
export default function placeFeet(): (frame: TFrame, gait: TGait, dt: number) => void {
  let previous: TGait;

  const tracks = feet.map(id => {
    return {
      step: `ParamStep${id}`,
      lift: `ParamLift${id}`,
      width: (id.endsWith("L") ? -1 : 1) * (id.length === 1 ? 15 : 7),
      x: 0,
      offset: 0,
      progress: 1
    };
  });

  return (frame, gait, dt) => {
    const project = gait?.project;

    if (!project) {
      previous = undefined;

      return;
    }

    for (const track of tracks) {
      const step = frame[track.step];

      if (step === undefined) {
        continue;
      }

      // 用落点附近的方向决定左右脚间距。竖向前进时分开两条腿，支撑期脚距不随躯干变化。
      const horizontal = Math.abs(project(step + 12) - project(step - 12)) / 24;

      const target = project(step) + track.width * (1 - horizontal);

      if (previous !== gait) {
        track.offset = previous ? track.x - target : 0;
        track.progress = previous ? 0 : 1;
      } else if (track.progress < 1 && frame[track.lift] > 0) {
        track.progress = Math.min(1, track.progress + dt / .09);
      }

      track.x = target + track.offset * (1 - ease(track.progress));
      frame[track.step] = track.x;
    }

    previous = gait;
  };
}
