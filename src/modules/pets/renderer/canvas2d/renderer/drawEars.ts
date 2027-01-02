/** 绘制随头部姿态变化的双耳。 */
import type Painter from "./Painter";

function kitten(p: Painter): void {
  const {
    coat
  } = p;

  const edge = coat.fluffy
    ? "C30 -25 30 -9 30 -1 Q30 3 34 5 L29 7 L32 12 Q28 12 25 15"
    : "C30 -25 32 2 25 15";

  p.fur(`M-30 -5 C-19 -26 12 -57 22 -43 ${edge} L13 32Z`, "", () => {
    p.glow(15, -39, 20, 21, "#fffac681");
    p.paint("M-24 -5 C-4 -29 15 -49 19 -35 Q26 -24 24 12Z", p.wash(-3, -40, 15, -4, "#ffeaba", "#fff2e3"));
    p.paint("M-14 -10 Q14 -48 18 -30 Q22 -15 19 9Z", p.wash(18, -33, 5, 1, "#c36862", "#ff9e95", "#ffc8ad"), 1.3, "#bd5e3c99");
    p.paint("M-12 -10 Q11 -41 16 -32 Q9 -29 9 -24 L7 -26 Q3 -20 5 -15 Q-4 -9 -12 -10", "#9e3f523b");
    p.line("M-9 -21 Q1 -33 10 -38 M14 -39 L16 -39", "#fffcdfcc", 1.9);
    p.paint("M2 -18 Q12 -28 16 -29 Q10 -26 2 -18 M14 -10 Q19 -8 18 0 Q16 -7 14 -10", "#ffdcc6");

    if (coat.fluffy) {
      p.paint("M-5 -8 Q-1 -17 8 -22 L4 -15 Q9 -20 14 -19 L8 -13 Q14 -17 19 -13 L16 -8Z", "#ffe5c0bc");
      p.paint("M-6 -5 Q5 -16 10 -17 L7 -10 Q15 -15 19 -14 Q12 -10 13 -6 L23 -9 L15 4Z", "#fff6d7");
      p.paint("M-4 -6 L11 -11 L7 -5 L17 -8 L14 1Z", "#fffdf0");
    }

    p.glow(24, -23, 10, 25, "#ffffce6b");
  }, 48);
}

function puppy(p: Painter): void {
  const {
    coat
  } = p;

  const lobes = coat.fluffy
    ? "Q46 64 39 63 Q32 73 26 68 Q15 74 10 65 Q1 66 2 56"
    : "C41 73 14 75 2 56";

  p.fur(`M-16 -9 C2 -43 55 -14 48 46 ${lobes} Q-1 18 -16 -9Z`, "", () => {
    p.paint("M-30 -36 H64 V80 H-30Z", p.wash(34, -22, 6, 67, "#ffd39888", "#ffd39b1a", "#78362d47"));
    p.glow(11, 28, 17, 53, "#54233185");
    p.glow(30, 5, 16, 25, "#ffdc9a68");
    p.paint("M-6 -10 Q15 3 17 29 L13 22 Q18 44 7 60 Q16 26 -6 -10 M20 62 Q43 57 46 18 Q51 55 34 64 L35 58Z", "#521f2433");
    p.paint("M4 -16 C30 -27 45 13 40 34 Q38 16 33 11 L34 20 Q24 -10 4 -16", "#fff1b84d");
    p.paint("M12 32 Q21 53 14 57 Q23 55 24 42 Q27 54 20 63 Q35 60 39 36 Q40 52 34 58 Q44 53 45 36 Q43 62 31 63 Q13 72 12 32", "#ffe5bc41");
    p.line("M20 -7 Q32 3 33 17 M8 34 Q12 54 9 55 M38 32 Q39 49 29 54", "#ffe5ad57", 1.3);
    p.paint("M20 1 Q31 27 25 41 Q28 23 20 1 M13 13 Q20 26 20 43 Q19 22 13 13", "#80402d4f");

    if (coat.fluffy) {
      p.line("M6 42 Q7 52 4 55 M25 47 Q25 56 19 60 M43 37 Q42 49 38 53", "#fff3c85e", 1.4);
      p.paint("M11 -12 Q22 -11 29 1 Q22 -7 11 -12 M28 1 Q34 4 35 14 Q31 6 28 1", "#fff3d685");
    }
  }, 72, coat.ink);
}

/**
 * 猫耳根藏到脸后，犬耳沿面颊两侧垂落。
 * @param p 当前角色。
 * @param cat 猫或狗的耳形。
 * @param twitch 耳根摆角。
 * @param turn 头部转向行走方向的比例。
 * @param far 是否仅画被脸遮住的远侧犬耳。
 * @param follow 滞后于落脚的回弹量，正值时耳尖扬起。
 * @returns {void} 无返回值。
 */
export default function drawEars(p: Painter, cat: boolean, twitch: number, turn = 0, far = false, follow = 0): void {
  const {
    ctx
  } = p;

  for (const side of [
    -1,
    1
  ]) {
    if (!cat && (far ? side < 0 : side > 0 && turn >= 0.55)) {
      continue;
    }

    ctx.save();

    if (!cat && side > 0 && !far) {
      ctx.globalAlpha *= 1 - turn / 0.55;
    }

    ctx.translate((cat ? 51 : 53) * side + (side > 0 ? 9 : 14) * turn, cat ? -39 : -41);
    ctx.scale(side * (side > 0 ? 1 - 0.23 * turn : 1), 1);
    ctx.rotate(twitch * (side > 0 ? 1 : -0.45));

    if (cat) {
      ctx.rotate((0.034 * turn + 0.07 * follow) * (side > 0 ? 0.66 : 1));
      kitten(p);
    } else {

      // 耳根随头固定，垂耳向身后摆动，远耳的摆幅受透视压缩。
      ctx.rotate(side * (0.08 * turn + 0.115 * follow) * (far ? 0.58 : 1));
      ctx.scale(1, 1 - (far ? 0.085 : 0.05) * follow);
      puppy(p);
    }

    ctx.restore();
  }
}
