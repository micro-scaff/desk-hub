/** 记录最近一次有效的光标移动，避免操作面板中的静止指针锁住猫咪视线。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";

/**
 * 跨帧记录坐标值。庭院和桌面会就地更新同一个视线对象。
 * @returns 按光标停留时间衰减指针吸引力的采样方法。
 */
export default function attention(): (input: IAvatarProps, dt: number) => IAvatarProps {
  let lastX = 0;

  let lastY = 0;

  let lastWeight = 0;

  let elapsed = 0;

  return (input, dt) => {
    const {
      gaze
    } = input;

    if (!gaze?.weight) {
      lastWeight = 0;

      return input;
    }

    const distance = Math.hypot(gaze.x - lastX, gaze.y - lastY, gaze.weight - lastWeight);

    if (distance > .02) {
      elapsed = 0;
      lastX = gaze.x;
      lastY = gaze.y;
      lastWeight = gaze.weight;
    } else {
      elapsed += dt;
    }

    const hold = input.catAction === "look" ? .43 : 1.75;

    const fade = ease((elapsed - hold) / .8);

    if (!fade) {
      return input;
    }

    return {
      ...input,
      gaze: fade === 1 ? undefined : {
        ...gaze,
        weight: gaze.weight * (1 - fade)
      }
    };
  };
}
