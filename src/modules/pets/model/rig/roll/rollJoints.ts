/** 利用每帧可见的眼、爪、翼和尾端标注驱动翻滚关节，隐藏的部位不参与运动。 */
import type IRollView from "../types/IRollView";
import type IPart from "../types/IPart";
import joint from "../joints/joint";

interface IJoint {
  x: number;
  y: number;
  radius: number;
  rotate: IPart["point"];
}

/**
 * 在随身体转动的局部空间内叠加前爪收拢、后肢蹬伸和头尾惯性。
 * @param view 当前视角的关节标记。
 * @param flex 物种的颈部、后足、前足、尾端转角和脊柱活动幅度。
 * @param beat 身体节拍，最后一项为蹬伸量。
 * @param stage 成长阶段。
 * @returns 相对于重心的分件投影函数。
 */
export default function rollJoints(view: IRollView, flex: number[], beat: number[], stage: number): IPart["point"] {
  const {
    box, center, material
  } = view;

  const {
    body = center, eyes = [], paws = [], tip, nose
  } = material ?? {};

  const [
    phase,
    angle
  ] = beat;

  const [
    kick
  ] = beat.slice(4);

  const [
    neck,
    rear,
    front,
    tail,
    spine
  ] = flex;

  const [
    w,
    h
  ] = box.slice(2);

  const speed = 1.13 - .12 * stage;

  const drift = Math.sin(phase * Math.PI) * speed;

  const lag = drift * Math.sin((angle - 31) * Math.PI / 90);

  const joints: IJoint[] = [];

  /**
   * 以根部为转轴，按末端到根部的骨长限制影响半径。
   * @param mark 末端的归一化坐标。
   * @param degrees 绕根部的局部角度。
   * @param width 受力区域的相对半径。
   * @param reach 从躯干中心至转轴的占比。
   * @returns {void} 无返回值。
   */
  function bind(mark: number[], degrees: number, width: number, reach: number): void {
    const x = (mark[0] - center[0]) * w;

    const y = (mark[1] - center[1]) * h;

    const a = (mark[0] - body[0]) * w * (1 - reach);

    const b = (mark[1] - body[1]) * h * (1 - reach);

    const radius = Math.max(width * Math.max(w, h), Math.hypot(a, b) * .81);

    const pivot = joint(undefined, x - a, y - b, degrees);

    joints.push({
      x,
      y,
      radius: radius * radius,
      rotate: (u, v) => {
        return pivot(u - x + a, v - y + b);
      }
    });
  }

  const face = eyes[0] ?? nose;

  if (face) {
    bind(face, neck * (.57 * lag - .38 * kick), .34, .48);
  }

  if (tip) {
    bind(tip, tail * drift * Math.sin(phase * 4 * Math.PI - 1.05), .26, .61);
  }

  for (const [
    i,
    paw
  ] of paws.entries()) {
    const rearward = face && Math.hypot(paw[0] - face[0], paw[1] - face[1]) > .5;

    bind(paw, (rearward ? -rear : front) * (kick + (i % 2 ? .34 : -.34) * lag), .17, .59);
  }

  return (x, y) => {
    let dx = 0;

    let dy = 0;

    for (const bone of joints) {
      const weight = 1 - ((x - bone.x) ** 2 + (y - bone.y) ** 2) / bone.radius;

      if (weight > 0) {
        const [
          u,
          v
        ] = bone.rotate(x, y);

        const gain = weight * weight * (3 - 2 * weight);

        dx += (u - x) * gain;
        dy += (v - y) * gain;
      }
    }

    return [
      x + dx,
      y + dy + spine * lag * (x / w) ** 2
    ];
  };
}
