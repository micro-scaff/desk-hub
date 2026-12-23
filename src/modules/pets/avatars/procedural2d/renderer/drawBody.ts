import type poseFrame from "../../../utils/poseFrame";
import type Painter from "./Painter";

/**
 * 尾部围绕连接点转动，固定图案、尾尖都在同一局部坐标系内。
 * @param p 当前绘制器。
 * @param cat 猫尾或狗尾。
 * @param wag 摆动幅度。
 * @returns {void} 无返回值。
 */
function tail(p: Painter, cat: boolean, wag: number): void {
  const {
    ctx, coat
  } = p;

  ctx.save();
  ctx.translate(-39, 16);
  ctx.rotate(wag * 0.11);

  if (!cat) {
    ctx.scale(1, 0.66);
  }

  const edge = coat.fluffy ? "Q-60 -6 -54 -10 L-60 -14" : "L-52 -13";

  p.fur(`M10 19 Q-46 31 -56 -4 ${edge} C-76 -64 -19 -57 -28 -31 Q-32 -2 7 -12Z`, p.marks.tail, () => {
    if (coat.tip) {
      p.paint("M-70 -61 H0 V-19 Q-30 -31 -70 -16Z", coat.tip);
    }
  });

  ctx.restore();
}

/**
 * 从后向前绘制尾巴、后腿、躯干和前爪。
 * @param p 当前绘制器。
 * @param cat 是否为猫咪模板。
 * @param motion 关节动画及动作权重。
 * @returns {void} 无返回值。
 */
export default function drawBody(p: Painter, cat: boolean, motion: ReturnType<typeof poseFrame>): void {
  const {
    ctx, coat
  } = p;

  const {
    stride, wag, rest, stretch, breathe
  } = motion;

  ctx.save();
  ctx.translate(116, 182 + 20 * rest + 8 * stretch - breathe * 1.5);
  tail(p, cat, wag);

  for (const side of [
    -1,
    1
  ]) {
    ctx.save();
    ctx.translate(44 * side + 9 * stride * side, 31 - 11 * rest - 7 * stretch);
    p.oval(0, 0, 25, 24, coat.base, 3);
    p.oval(4, 12, 18, 13, coat.paws || coat.base, 2);
    ctx.restore();
  }

  ctx.save();
  ctx.rotate(stretch * 0.22);
  ctx.scale(1 + 0.14 * rest + 0.08 * stretch, 1 - 0.36 * rest - 0.16 * stretch);
  p.fur("M-62 10 C-61 -84 53 -69 60 2 C74 73 -74 74 -62 10Z", p.marks.torso, () => {
    if (coat.belly) {
      p.oval(12, 34, 39, 32, coat.belly);
    }

    if (coat.chest) {
      const tuft = coat.fluffy ? "L24 26 L19 34 L11 27 L-1 31 L1 21" : "Q14 35 1 21";

      p.paint(`M-30 -47 H54 Q55 8 33 18 ${tuft} Q-39 13 -30 -47`, coat.chest);
    }
  });
  ctx.restore();

  for (const side of [
    -1,
    1
  ]) {
    ctx.save();
    ctx.translate(13 + side * 28 + stretch * 8, 14);
    ctx.rotate(-0.06 - 0.42 * stride * side - 0.91 * stretch);
    ctx.scale(1, 1 - rest * 0.46 + stretch * 0.21);
    p.fur("M-14 -9 C-18 22 -18 45 0 45 Q21 45 14 -9 C8 -23 -7 -23 -14 -9Z", "", () => {
      if (coat.paws) {
        p.oval(0, 41, 26, 18, coat.paws);
      }
    });
    p.oval(3, 39, 17, 12, coat.paws || coat.base, 2.6);
    p.paint("M0 51 V46 M8 50 V46", "transparent", 2, "#7548356e");
    ctx.restore();
  }

  ctx.restore();
}
