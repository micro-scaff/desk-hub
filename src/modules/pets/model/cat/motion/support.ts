/** 在投影后的路线中记住每个支撑点，改道时持爪，只有脚抬起后才向新方向追赶。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";

type TGait = IAvatarProps["gait"];

/**
 * 为四足分别建立路线与落脚记录，近侧为右足。
 * @returns 就地校准本帧足端位置的方法。
 */
export default function support(): (p: Record<string, number>, gait: TGait, dt: number)=>void {
  let previous: TGait;

  const paws = [
    "FR",
    "FL",
    "HR",
    "HL"
  ].map(id => {
    return {
      x: `ParamStep${id}`,
      up: `ParamLift${id}`,
      side: id.endsWith("R") ? 6 : -6,
      last: 0,
      correction: 0,
      progress: 1
    };
  });

  return (p, gait, dt) => {
    const project = gait?.project;

    if(!project) {
      previous = undefined;

      return;
    }

    for (const paw of paws) {
      const x = p[paw.x];

      const tangent = Math.min(1, Math.abs(project(x + 9) - project(x - 9)) / 18);

      // 纵向行进时水平步距接近零，将两爪收回各自肩髋下方，避免两侧叠成一条腿。
      // 使用掌心处的切线计算横向间距，使支撑点在转弯进入画面前保持不动。
      const splay = 2 * ease(tangent / .64) - 1;

      const anchor = project(x) + paw.side * (1 - tangent) * splay;

      if(previous !== gait) {
        paw.correction = previous ? paw.last - anchor : 0;
        paw.progress = previous ? 0 : 1;
      } else if(paw.progress < 1 && p[paw.up] > .01) {
        paw.progress = Math.min(1, paw.progress + dt / .11);
      }

      paw.last = anchor + paw.correction * (1 - ease(paw.progress));
      p[paw.x] = paw.last;
    }

    previous = gait;
  };
}
