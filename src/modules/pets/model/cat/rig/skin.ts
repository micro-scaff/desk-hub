/** 以肩髋和掌底为约束，让整条腿的原画沿同一条柔性骨轴弯曲。 */
import type IPart from "../../rig/types/IPart";
import type solve from "./solve";
import type skeleton from "./skeleton";

/**
 * 从原画实测的肩髋、袜口、趾心和足底位置计算连续形变。
 * 肘膝影响整条骨轴，掌心以下保留原画脚趾，所有色区共用分割线上的顶点。
 * @param chain 当前腿的关节位置。
 * @param rig 当前躯干和全局投影。
 * @param front 是否为前肢。
 * @returns 输入整腿归一化坐标的投影函数。
 */
export default function skin(chain: ReturnType<typeof solve>, rig: ReturnType<typeof skeleton>, front: boolean): IPart["point"] {
  const {
    world, spec
  } = rig;

  const {
    root, hinge, ankle, end, pressure, tilt
  } = chain;

  const {
    axis, toe, sole, width, palm
  } = front ? spec.arm : spec.haunch;

  const cuff = axis[12] / 100;

  const foot = palm * (1 + .045 * pressure);

  const shoulder = front ? width : width * (1 + .15 * rig.p.sit);

  // 远侧抬起的前臂沿视线缩短，保留弯腕处的体积以免胸毛遮至仅剩细线。
  const volume = front && rig.stage === 1 ? Math.min(1, chain.lift / 38) * (1 - rig.p.walk) * (1 - rig.p.drag) : 0;

  // 承重时趾腹变扁，足底始终在同一条地面线上。
  const depth = (9 - pressure * .65) / (sole - .89);

  const cs = Math.cos(tilt);

  const sn = Math.sin(tilt);

  const px = end[0] - sn * (9 - (sole - .8) * depth);

  const py = end[1] + cs * (9 - (sole - .8) * depth);

  const dx = px + cs * foot * (cuff - toe) - root[0];

  const dy = py + sn * foot * (cuff - toe) - root[1];

  const length = Math.max(1, Math.hypot(dx, dy));

  const nx = dy / length;

  const ny = -dx / length;

  const limit = Math.min(length * .32, 23);

  /**
   * 将关节相对骨轴的偏移分给曲线控制点，短肢深蹲时限制折弯。
   * @param joint 肘、膝、腕或跗的局部坐标。
   * @returns 在法线方向的有符号偏移。
   */
  function lateral(joint: [number, number]): number {
    const offset = (joint[0] - root[0]) * nx + (joint[1] - root[1]) * ny;

    return Math.max(-limit, Math.min(limit, offset));
  }

  const elbow = lateral(hinge) * (front ? .84 : .7) * (1 - rig.frontView);

  const lean = Math.atan2(dx, dy);

  const twist = Math.atan2(Math.sin(lean + tilt), Math.cos(lean + tilt));

  const sweep = Math.max(-1.2, Math.min(1.2, twist));

  const crown = lean - .63 * Math.sin(lean);

  const wrist = lateral(ankle) * .45 + sweep * limit * .62;

  const rise = Math.max(25, Math.min(46, length * .58));

  /**
   * 沿立面骨轴采样。脚掌以刚性局部坐标定位，肘膝采用三次贝塞尔权重。
   * @param u 原画横坐标。
   * @param v 原画纵坐标。
   * @returns 当前画面上的位置。
   */
  function point(u: number, v: number): [number, number] {
    if (v >= .8) {
      const across = (u - toe) * foot;

      const along = (v - .8) * depth;

      return world(px + across * cs - along * sn, py + across * sn + along * cs);
    }

    const t = Math.max(0, (v - .2) / .6);

    const fade = t * t * (3 - 2 * t);

    const top = Math.min(0, v - .2) * rise * 4;

    const curve = 3 * t * (1 - t) * ((1 - t) * elbow + t * wrist);

    const x = root[0] + t * dx + curve * nx + top * Math.sin(crown);

    const y = root[1] + t * dy + curve * ny + top * Math.cos(crown);

    const span = shoulder + (foot - shoulder) * fade + width * 1.28 * t * (1 - t) * volume;

    // 逐个测量原画从 v=.2 到 .8 每隔 .05 的透明度重心，先解开画中自带的弧度。
    const row = Math.min(11, Math.floor(t * 12));

    const raw = (axis[row] + (axis[row + 1] - axis[row]) * (t * 12 - row)) / 100;

    const neutral = axis[0] / 100 * (1 - t) + cuff * t;

    const weight = Math.min(1, (1 - t) * 3.5) * (front ? .37 : .73);

    const across = (u - neutral - (raw - neutral) * weight) * span;

    const elbowWeight = Math.max(0, (t - .44) / .56);

    const slope = tilt - sweep * (1 - elbowWeight ** 2 * (3 - 2 * elbowWeight)) * .83;

    return world(x + across * Math.cos(slope), y + across * Math.sin(slope));
  }

  return point;
}
