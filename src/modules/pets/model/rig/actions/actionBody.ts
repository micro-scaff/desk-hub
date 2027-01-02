/** 动作原画的躯干坐标系和沿脊柱传播的连续波。 */
import type IActionPose from "../types/IActionPose";
import type IPart from "../types/IPart";
import joint from "../joints/joint";

/**
 * 计算躯干绕自身重心的姿态，不移动画布的落地线。
 * @param box 分件的局部矩形。
 * @param pose 物种动作在当前帧的骨架参数。
 * @param load 交接时的短暂蓄力，范围零到一。
 * @param volume 外观设置中的蓬松度变化。
 * @returns 将静态关节点投影到当前姿态的函数。
 */
export default function actionBody(box: number[], pose: IActionPose, load: number, volume: number): IPart["point"] {
  const [
    left,
    top,
    width,
    height
  ] = box;

  const [
    dx = 0,
    dy = 0,
    angle = 0,
    sx = 1,
    sy = 1,
    u = .5,
    v = .55
  ] = pose.body;

  const [
    phase = 0,
    heightWave = 0,
    length = 1,
    sway = 0
  ] = pose.wave ?? [];

  const cx = left + width * u;

  const cy = top + height * v;

  const pivot = joint(undefined, cx + dx, cy + dy + (1 - v) * height * .067 * load, angle);

  const wide = sx + .024 * load + .024 * volume;

  const high = sy - .067 * load;

  const k = 2 * Math.PI / (Math.max(.08, length) * width);

  return (x, y) => {
    const [
      a,
      b
    ] = pivot((x - cx) * wide, (y - cy) * high);

    if (!heightWave && !sway) {
      return [
        a,
        b
      ];
    }

    const beat = phase + k * (x - cx);

    return [
      a + sway * Math.cos(beat),
      b + heightWave * Math.sin(beat)
    ];
  };
}
