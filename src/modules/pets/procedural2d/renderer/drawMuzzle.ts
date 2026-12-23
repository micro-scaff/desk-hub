import type Painter from "./Painter";

/**
 * 区分粉鼻猫的微笑和垂耳犬的吐舌。低头进食及睡觉时合嘴。
 * @param p 当前角色的绘制器。
 * @param cat 是否绘制猫咪。
 * @param tongue 舌头露出的比例。
 * @param turn 头部转向行进方向的比例。
 * @returns {void} 无返回值。
 */
export default function drawMuzzle(p: Painter, cat: boolean, tongue: number, turn = 0): void {
  const {
    ctx, coat
  } = p;

  ctx.save();
  ctx.translate(7 * turn, (cat ? 18 : 20) + 4 * turn);
  ctx.scale(1 - 0.14 * turn, 1);

  if (!cat) {
    ctx.scale(1.16, 1.16);
  }

  p.glow(0, 6, 32, 19, "#b972574d");
  p.paint("M-25 4 C-29 -7 -10 -17 0 -14 C13 -17 28 -6 25 4 C23 14 7 14 0 10 C-8 15 -22 13 -25 4", p.wash(-2, -14, 2, 15, "#fff9eddf", "#fffef5", "#ffe3cc99"));

  if (!cat && tongue > 0.02) {
    ctx.save();
    ctx.translate(0, 5);
    ctx.scale(1, tongue);
    p.paint("M-13 -1 Q-10 12 0 12 Q11 12 14 -1 Q6 2 0 -1 Q-5 3 -13 -1Z", "#733335");
    p.paint("M-8 3 Q0 0 8 3 C10 18 -9 18 -8 3Z", p.wash(0, 3, 0, 15, "#dc6272", "#ffa9a5"), 1.2, "#9e444a");
    p.line("M0 3 L0 8", "#b43b578c", 1.3);
    p.oval(-3, 10, 1.6, 0.8, "#ffd9c6");
    ctx.restore();
  }

  p.line("M0 -3 L0 3 M-12 4 Q-8 10 0 3 Q8 10 12 4", "#653433", 2.1);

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
      p.paint("M54 1 Q76 -6 98 -4 Q76 -5.2 54 2.3Z M56 7 Q79 7 98 17 Q79 7.8 56 8.2Z M51 12 Q79 19 86 34 Q79 20 51 13.3Z", p.wash(54, 7, 99, 6, "#84392596", "#7e382acc", "#c88e62a8"));
      ctx.restore();
    }
  }

  ctx.translate(0, cat ? -4 : -5);

  if (!cat) {
    ctx.scale(1.52, 1.42);
  }

  p.paint("M-6 -2 C-6 -6 6 -6 6 -2 Q6 1 0 4 Q-6 1 -6 -2", coat.nose, 1.3, "#6e3635c0");
  p.paint("M-6 -2 Q0 0 6 -2 Q5 2 0 4 Q-5 1 -6 -2", "#5c1e3470");
  p.oval(-1.7, -2.6, 2.3, 1.1, "#ffede7c7");
  ctx.restore();
}
