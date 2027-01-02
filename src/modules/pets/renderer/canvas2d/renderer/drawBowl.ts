/** 绘制进食时的食碗和食物。 */
import type Painter from "./Painter";

/**
 * 以底足为参照绘制陶瓷碗、亮边、粮粒和爪印。
 * @param p 当前画布的绘制器。
 * @returns {void} 无返回值。
 */
export default function drawBowl(p: Painter): void {
  const {
    ctx
  } = p;

  ctx.save();
  ctx.translate(151, 216);
  p.oval(0, 28, 45, 5, "#66372037");
  p.paint("M-42 0 L-33 24 Q-25 33 28 28 L33 25 L42 0Z", p.wash(-36, 0, 35, 18, "#f87a48", "#ffc46e", "#ef7244"), 1.8);
  p.line("M-32 11 L-29 18", "#fff5c6ad", 3.5);
  p.oval(0, 0, 43, 10, "#973b27");
  p.oval(0, 0, 42, 9, "#ffe7ac");
  p.oval(0, 0, 36, 6, "#773523");

  for (let i = -4; i <= 4; i++) {
    const y = Math.sin(i * 5) * 2;

    p.oval(i * 7.3, y - 4, 5.3, 4.5, p.wash(0, y - 8, 0, y, "#edaa5c", "#8b361c"));
    p.oval(i * 7.3 - 1.8, y - 6, 1.5, 1, "#ffe5b39d");
  }

  p.oval(0, 21, 5, 3.7, "#fff2d4");
  p.oval(0, 15, 1.9, 2.1, "#fff2d4");
  p.oval(-5, 16, 1.8, 2, "#fff2d4");
  p.oval(5, 16, 1.8, 2, "#fff2d4");
  ctx.restore();
}
