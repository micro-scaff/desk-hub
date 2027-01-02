/** 在站、坐、卧和梳洗之间换脚。按掌心实际位移安排离地，避免四只爪子同时滑动。 */
import ease from "../../../utils/math/ease";
import stanceOffset from "./stanceOffset";

type TFrame = Record<string, number>;

/**
 * 取得相对于标准站姿的足端偏移，包含坐卧造成的位移。
 * @param p 骨架姿态。
 * @param leg 四足编号。
 * @returns 足端在模型横轴上的位移。
 */
function offset(p: TFrame, leg: string): number {
  return p[`ParamStep${leg}`] + stanceOffset(p, leg);
}

/**
 * 向前收脚时远掌先行，向后退时近掌先行。已经悬空或正在梳洗的脚由原动作接管。
 * @param p 合成后的姿态。
 * @param from 上一动作最后显示的姿态。
 * @param to 本帧的目标姿态。
 * @param ratio 切换进度，范围 0 到 1。
 * @returns {void} 无返回值。
 */
export default function changeSupport(p: TFrame, from: TFrame, to: TFrame, ratio: number): void {

  // 退向食盆或离开食盆时，前后掌会先后经过同一片地面，先让靠近落点的一对让开。
  const backward = ease((offset(from, "HL") - offset(to, "FR") - 33) / 10);

  const ahead = ease((offset(to, "HL") - offset(from, "FR") - 33) / 10);

  for (const pair of [
    "F",
    "H"
  ]) {
    const near = `${pair}R`;

    const far = `${pair}L`;

    const dx = offset(to, near) - offset(from, near) + offset(to, far) - offset(from, far);

    const delay = pair === "F" ? backward : ahead;

    const duration = 1 - .39 * Math.max(backward, ahead);

    const time = (ratio - .39 * delay) / duration;

    for (const leg of [
      near,
      far
    ]) {
      const lift = `ParamLift${leg}`;

      const grip = pair === "F" ? "paw" : "scratch";

      const hold = leg === near ? Math.max(from[grip], to[grip]) : 0;

      const grounded = 1 - ease(Math.max(hold * 4, from[lift] / 4, to[lift] / 4));

      const start = offset(from, leg);

      const distance = offset(to, leg) - start;

      const forward = ease(.5 + dx / 12);

      const step = ease(2 * time - (leg === near ? forward : 1 - forward));

      const height = Math.min(9, .32 * Math.abs(distance)) * Math.sin(Math.PI * step) ** 2;

      p[`ParamStep${leg}`] += grounded * (start + distance * step - offset(p, leg));
      p[lift] += height * grounded;
      p[`ParamPressure${leg === near ? far : near}`] += .054 * height * grounded;
    }
  }
}
