import type Painter from "./Painter";

/**
 * 同侧光源照亮两只眼睛，眼皮带动虹膜和高光一起闭合。
 * @param p 当前角色的绘制器。
 * @param cat 猫咪的眼尾略翘。
 * @param open 睁眼程度。
 * @param sleep 睡眠时放松眼睑。
 * @param turn 侧头时远眼的透视强度。
 * @returns {void} 无返回值。
 */
export default function drawEyes(p: Painter, cat: boolean, open: number, sleep: boolean, turn = 0): void {
  const {
    ctx, coat
  } = p;

  for (const side of [
    -1,
    1
  ]) {
    ctx.save();
    ctx.translate(side * ((cat ? 36 : 34) - 7 * turn), (cat ? 5 : 3) - (side > 0 ? 4 : 0) * turn);
    ctx.scale(1 - (side > 0 ? 0.32 : 0.03) * turn, 1);
    p.glow(side * 9, 20, 26, 13, "#ff7a7e80");
    p.glow(side * 9, 20, 16, 10, "#ffb39094");

    ctx.save();
    ctx.scale(side, 1);

    if (cat) {
      p.paint("M-8 -23 Q-2 -29 6 -24 Q-5 -25 -8 -23", "#9b472882");
      p.line("M1 19 L-2 22 M6 19 L3 23 M11 19 L8 22", "#ce605564", 1.2);
    } else {
      p.paint("M-8 -26 C-8 -33 7 -31 10 -24 Q9 -20 0 -23 Q-7 -21 -8 -26", "#fff2d2cf");
      p.oval(12, 18, 2, 1.2, "#fff6daab");
      p.oval(17, 17, 0.9, 0.9, "#fff6daab");
    }

    ctx.restore();

    if (open < 0.15) {
      p.line(sleep ? "M-12 4 Q0 15 12 4" : "M-12 7 Q-1 -6 12 7", "#522930", 3.4);
    } else {
      ctx.scale(cat ? 1 : 0.94, open);
      p.glow(0, -5, 23, 22, "#9441397e");
      p.oval(0, 1, 15.8, 17.2, "#fff7e7");
      p.oval(0, -0.6, 15.2, 16.6, cat ? "#24252e" : "#482325");
      p.oval(-side * 0.35, 0.2, 13.8, 15.2, coat.eyes);
      p.oval(0, 0, 13.8, 15.3, p.wash(0, -15, 0, 16, "#21172feb", "#1e102200", cat ? "#d7ff9fb8" : "#ffb74abd"));
      p.paint("M-13 0 L-12 4 L-10 3 M-9 11 L-7 8 L-7 12 M-5 14 L-4 9 L-3 14 M-1 15 L0 10 L1 15 M2 14 L4 10 L4 14 M7 12 L7 9 L9 11 M10 6 L13 5 L12 8", "#fff4c854");
      const pupil = cat ? p.wash(0, -14, 0, 9, "#221f31", "#181c2a", "#1a3841")
        : p.wash(0, -14, 0, 9, "#351e29", "#241426", "#432630");

      p.oval(-side * 0.6 + 2.4 * turn, -2, cat ? 10 : 10.6, cat ? 11.4 : 12.1, pupil);
      p.paint("M-13 -4 C-11 -20 10 -19 13 -4 C8 -7 1 0 -13 -4", p.wash(0, -15, 0, -2, "#f3c6b287", "#c6c2ff12"));
      p.paint("M-10 8 Q-3 18 9 9 Q3 19 -10 8", "#fff0b88a");
      ctx.save();
      ctx.scale(side, 1);
      p.paint(cat
        ? "M-15 -3 C-13 -21 9 -25 16 -10 L20 -12 Q19 -8 15 -6 L15 0 C12 -18 -8 -22 -15 -3"
        : "M-15 -3 C-13 -24 14 -23 15 -2 C11 -18 -8 -21 -15 -3", "#542a27");
      ctx.restore();
      p.glow(-5, -8, 9, 9, "#fff1e89e");
      p.oval(-5, -8.4, 4.1, 4.5, "#fffef8");
      p.oval(6.6, 5.6, 2.1, 2.2, "#fff8e4");
      p.oval(-8, 7.2, 0.95, 1.1, cat ? "#ceffdd" : "#ffde8b");
    }

    ctx.restore();
  }
}
