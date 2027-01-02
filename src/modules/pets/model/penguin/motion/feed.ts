/** 企鹅从冰盘衔鱼并抛起，视线追随小鱼直至仰头接住。 */
import ease from "../../../utils/math/ease";

/**
 * 按食物的位置联动头颈、喙和眼睛。
 * @param time 进食经过的秒数。
 * @param stage 生长阶段，补偿喙尖到食盆的距离。
 * @returns 身体和道具的局部关节值。
 */
export default function feed(time: number, stage: number): Record<string, number> {
  const growth = stage * 1.7;

  const t = time % 2.4;

  const lift = ease((t - .09) / .42) * ease((2.4 - t) / .43);

  const arc = Math.max(0, 1 - ((t - .83) / .345) ** 2);

  const swallow = ease((t - 1.14) / .16) * ease((1.71 - t) / .28);

  const open = ease((lift - .12) * 2.4) * (1 - swallow);

  return {
    ParamFeed: 1,
    ParamHeadScale: .93,
    ParamHeadY: 64 + growth - 60 * lift + 10 * swallow,
    ParamAngleY: 1 - 1.22 * lift - .33 * arc,
    ParamBite: ease(t / .11) * ease((1.36 - t) / .18),
    ParamToss: arc,
    ParamEyeBallY: .81 - 1.79 * arc,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamMouthOpenY: (.84 - .53 * arc) * (1 - swallow),
    ParamWing: 8 + 32 * arc,
    ParamPitch: 3 * swallow
  };
}
