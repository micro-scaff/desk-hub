import type poseFrame from "../../../utils/poseFrame";
import type Painter from "./Painter";
import drawTail from "./drawTail";
import drawWalkLeg from "./drawWalkLeg";

function side(p: Painter, bob: number, run: number): void {
  const {
    ctx, coat
  } = p;

  ctx.save();
  ctx.translate(121 - 4 * run, bob + 182 - 13 * run);
  ctx.scale(0.84 + 0.16 * run, 1.23 - 0.23 * run);
  p.fur("M-70 6 C-72 -28 -38 -38 -13 -37 C18 -36 53 -57 65 -16 Q81 21 46 34 Q11 43 -22 37 Q-67 37 -70 6Z", p.marks.torso, () => {
    if (coat.belly) {
      p.paint("M-52 35 Q-23 22 -18 24 L-21 21 Q7 27 22 16 Q42 6 60 10 V49 H-56Z", coat.belly);
    }

    p.glow(-36, -28, 51, 32, "#fff5b9a1");
    p.glow(22, -15, 60, 33, "#6b2e2385");
    p.glow(-30, 35, 78, 20, "#a965425b");
    p.line("M-56 -20 Q-45 -28 -33 -29 M-46 -19 L-43 -21", "#fff6cf95", 2);
  }, 80);

  if (coat.chest) {
    const ruff = coat.fluffy
      ? "M35 -19 Q45 16 60 25 L60 21 Q74 18 73 11 L69 9 Q81 2 73 -16 L64 -36Z"
      : "M35 -19 Q53 32 67 15 Q78 2 64 -36Z";

    p.paint(ruff, coat.chest, 1, "#874b2c68");
    p.clip(ruff, () => {
      p.glow(50, -15, 49, 30, "#94533c8f");
      p.line("M57 5 Q60 9 65 9", "#fffdf6af", 2);
    });
  }

  ctx.restore();
}

/**
 * 侧身小跑，近前腿与远后腿同相，另一对反相。头部由外层按步幅点动。
 * @param p 当前角色。
 * @param cat 是否为猫咪。
 * @param motion 含正弦步态和余弦抬脚相位的动作权重。
 * @param bob 身体随重心移动的纵向偏移。
 * @returns {void} 无返回值。
 */
export default function drawWalk(p: Painter, cat: boolean, motion: ReturnType<typeof poseFrame>, bob: number): void {
  const {
    ctx
  } = p;

  const {
    run, stride, swing, wag
  } = motion;

  // 一个周期前行画布宽度的 60%，支撑半周期内脚掌从 +38.4 匀速后移到 -38.4。
  const position = Math.atan2(stride, Math.abs(swing)) * 2 / Math.PI;

  const range = 256 * 0.6 / 4;

  const sign = swing > 0 ? 1 : -1;

  const swingX = range * stride * sign;

  const groundX = -range * position * run * sign;

  const pair = (near: boolean): void => {
    for (const fore of [
      false,
      true
    ]) {
      const rising = (near === fore) === (swing > 0);

      const height = rising ? swing ** 2 : 0;

      const top = 194 - 24 * run + bob + (fore ? -1 : 1) * stride * 2;

      drawWalkLeg(p, fore, near, top, rising ? swingX : groundX, height, run);
    }
  };

  ctx.save();
  ctx.translate(79 - 11 * run, 197 - 50 * run + bob);
  ctx.scale(1 - 0.16 * run, 1 + 0.08 * run);
  ctx.rotate(0.84 * run + 0.07 * stride);
  ctx.translate(42, -15);
  drawTail(p, cat, wag);
  ctx.restore();
  pair(false);
  side(p, bob, run);
  pair(true);
}
