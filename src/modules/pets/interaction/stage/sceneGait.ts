/** 按演出中的线性走位计算脚掌落点，让模仿和追逐沿用桌宠的关节定位。 */
import type {
  IPoint
} from "@/shared/utils/geometry";

import type IAvatarProps from "../../contracts/IAvatarProps";

/**
 * 上一段走完的相位传给下一段。快速扑跳时限制步频，直走和转弯都不重置迈步脚。
 * @param animation 本次合成器动画。
 * @param distance 屏幕坐标位移（像素）。
 * @param size 宠物画幅（像素）。
 * @param duration 当前段毫秒数。
 * @param phase 上一段结束的步态相位（弧度）。
 * @returns 用于角色关节和支撑脚修正的时钟，没有位移时为空。
 */
export default function sceneGait(animation: Animation, distance: IPoint, size: number, duration: number, phase: number): IAvatarProps["gait"] {
  const length = Math.hypot(distance.x, distance.y);

  if (length < 1 || !size || !duration) {
    return;
  }

  const period = Math.max(320, duration * .6 * size / length);

  const slope = Math.abs(distance.x) / length;

  return {
    period,
    phase: () => {
      return phase + Number(animation.currentTime ?? 0) * 2 * Math.PI / period;
    },
    project: step => {
      return step * slope;
    }
  };
}
