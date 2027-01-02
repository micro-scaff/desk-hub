/** 组合动作专用的躯干、关节和支撑足，单一连续网格保留肢体之间原画的遮挡关系。 */
import type IPart from "../types/IPart";
import type IActionPose from "../types/IActionPose";
import type IActionSurface from "../types/IActionSurface";
import supportAction from "./supportAction";
import actionBody from "./actionBody";
import actionChain from "./actionChain";

/**
 * 每根骨链按原画内的实际区域施力，交叠区域归一化使接缝两侧使用相同边界。
 * @param surface 此动作的图集元数据。
 * @param pose 当前物种的骨架姿态。
 * @param load 切换姿势时的重心下压。
 * @param volume 蓬松度相对默认值的变化。
 * @returns 每个绑定顶点在逻辑画布内的坐标。
 */
export default function actionMesh(surface: IActionSurface, pose: IActionPose, load: number, volume: number): IPart["point"] {
  const body = actionBody(surface.box, pose, load, volume);

  const free = (pose.bones ?? []).map(bone => {
    return actionChain(surface, body, bone, false);
  });

  const feet = (pose.feet ?? []).map(foot => {
    return actionChain(surface, body, foot, true);
  });

  return supportAction(surface, (x, y) => {
    const [
      px,
      py
    ] = body(x, y);

    let sum = 0;

    let dx = 0;

    let dy = 0;

    for (const link of free) {
      const weight = link.weight(x, y);

      if (weight > 0) {
        const [
          u,
          v
        ] = link.point(x, y);

        sum += weight;
        dx += weight * (u - px);
        dy += weight * (v - py);
      }
    }

    const tx = px + dx / Math.max(1, sum);

    const ty = py + dy / Math.max(1, sum);

    // 趾尖优先于肩背和尾部，避免承重时随呼吸及摆尾滑动。
    sum = 0;
    dx = 0;
    dy = 0;

    for (const foot of feet) {
      const weight = foot.weight(x, y);

      if (weight > 0) {
        const [
          u,
          v
        ] = foot.point(x, y);

        sum += weight;
        dx += weight * (u - tx);
        dy += weight * (v - ty);
      }
    }

    return [
      tx + dx / Math.max(1, sum),
      ty + dy / Math.max(1, sum)
    ];
  });
}
