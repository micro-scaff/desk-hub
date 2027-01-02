/** 根据头部朝向和进食进度绘制口鼻。 */
import type poseFrame from "../../avatar/poseFrame";
import type Painter from "./Painter";

function mouth(p: Painter, cat: boolean, motion: ReturnType<typeof poseFrame>): void {
  const {
    feed, lick, pet, rest, nuzzle
  } = motion;

  const {
    ctx
  } = p;

  const awake = Math.max(0, 1 - rest - feed);

  const smile = pet * awake;

  const pant = cat ? 0 : awake;

  const opening = pant + (cat ? 0.8 : 0.18) * smile + 0.16 * feed + 1.05 * lick;

  if (opening < 0.02) {
    return;
  }

  ctx.save();
  ctx.translate(0, 5);
  ctx.scale((cat ? 0.88 : 1) + 0.12 * smile, opening);
  p.paint("M-13 -1 Q-10 12 0 12 Q11 12 14 -1 Q6 2 0 -1 Q-5 3 -13 -1Z", p.wash(0, 0, 0, 12, "#491f2b", "#79333b", "#ac4b52"));
  ctx.restore();

  const length = 11 * pant + (cat ? 5.5 : 2) * smile + (cat ? 28 : 22) * lick;

  if (length > 0.4) {
    ctx.save();
    ctx.translate(0, 5 + 2 * Math.min(1, opening));
    ctx.rotate(-0.1 * nuzzle - 0.08 * lick + 0.12 * motion.swing * pant);
    ctx.scale((cat ? 0.83 : 1) + 0.21 * lick, length / 12);
    p.paint("M-8 1 Q0 -2 8 1 C10 16 -10 16 -8 1Z", p.wash(0, 0, 0, 12, "#ce425d", "#f77989", "#ffaaa0"), 1.2, "#9e444a");
    p.line("M0 0 Q-0.4 3 0 6", "#af385ba8", 1.3);
    p.oval(-3.5, 7.7, 1.45, 0.78, "#ffdfd6cb");
    ctx.restore();
  }
}

function nose(p: Painter, cat: boolean, motion: ReturnType<typeof poseFrame>): void {
  const {
    ctx, coat
  } = p;

  const sniff = 0.46 * motion.breathe + 0.54 * Math.abs(motion.gaze);

  ctx.translate(0, (cat ? -4 : -5) - 0.64 * sniff);
  ctx.scale((cat ? 1 : 1.52) * (1 + 0.055 * sniff), cat ? 1 : 1.42);
  p.glow(0, 2, 10, 5.5, "#7c332563");
  p.paint("M-6 -2 C-6 -6 6 -6 6 -2 Q6 1 0 4 Q-6 1 -6 -2", coat.nose, 1.3, "#6e3635c0");
  p.paint("M-6 -2 Q0 0 6 -2 Q5 2 0 4 Q-5 1 -6 -2", p.wash(0, -2, 0, 4, "#632a3a35", "#451d3299"));
  p.paint("M-5 -1 Q-2 -2 -2 1 Q-3 0 -5 0 M5 -1 Q2 -2 2 1 Q3 0 5 0", cat ? "#88353e8c" : "#1a0f1be0");
  p.oval(-1.7, -2.7, 2.15, 1.05, "#ffede7c7");
  p.oval(1.55, -2.9, 0.6, 0.46, "#fff6f0a6");
}

/**
 * 口鼻随头部转向，舌根固定在唇下，舌尖随舔食动作伸缩。
 * @param p 当前角色的绘制器。
 * @param cat 是否绘制猫咪。
 * @param motion 当前动作及口舌、表情权重。
 * @param turn 头部转向行进方向的比例。
 * @returns {void} 无返回值。
 */
export default function drawMuzzle(p: Painter, cat: boolean, motion: ReturnType<typeof poseFrame>, turn = 0): void {
  const {
    ctx
  } = p;

  ctx.save();
  ctx.translate(7 * turn, (cat ? 18 : 20) + 4 * turn);
  ctx.scale(1 - 0.14 * turn, 1);

  if (!cat) {
    ctx.scale(1.16, 1.16);
  }

  p.glow(0, 6, 32, 19, "#b972574d");
  p.paint("M-25 4 C-29 -7 -10 -17 0 -14 C13 -17 28 -6 25 4 C23 14 7 14 0 10 C-8 15 -22 13 -25 4", p.wash(-2, -14, 2, 15, "#fff9eddf", "#fffef5", "#ffe3cc99"));
  p.glow(-12, -3, 13, 11, "#fffdf4de");
  p.glow(12, -3, 13, 11, "#fffdf4de");

  mouth(p, cat, motion);
  ctx.save();
  ctx.scale(1 + 0.22 * motion.pet, 1);
  p.line("M-13 4 Q-9 12 0 5 Q9 12 13 4", "#be6e543f", 2.6);
  p.line("M0 -3 L0 3 M-12 4 Q-8 10 0 3 Q8 10 12 4", "#653433", 2.1);
  ctx.restore();

  if (cat) {
    for (const side of [
      -1,
      1
    ]) {
      ctx.save();
      ctx.scale(side, 1);
      p.oval(16, -2, 0.95, 0.9, "#ba785d9c");
      p.oval(19, 0, 0.75, 0.75, "#ba785d9c");
      p.oval(15, 1.4, 0.7, 0.7, "#ba785d9c");
      ctx.scale(1 + (side > 0 ? -0.29 : 0.55) * turn, 1);
      ctx.translate(54, 6);
      ctx.rotate(0.036 * motion.breathe + 0.055 * motion.stride - 0.09 * motion.pet);
      ctx.translate(-54, -6);
      p.paint("M54 1 Q76 -6 98 -4 Q76 -5.2 54 2.3Z M56 7 Q79 7 98 17 Q79 7.8 56 8.2Z M51 12 Q79 19 86 34 Q79 20 51 13.3Z", p.wash(54, 7, 99, 6, "#84392596", "#7e382acc", "#c88e62a8"));
      ctx.restore();
    }
  }

  nose(p, cat, motion);
  ctx.restore();
}
