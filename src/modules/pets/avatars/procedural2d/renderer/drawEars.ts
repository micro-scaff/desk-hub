import type Painter from "./Painter";

function kitten(p: Painter): void {
  const {
    coat
  } = p;

  const edge = coat.fluffy
    ? "C30 -25 30 -9 30 -1 Q30 3 34 5 L29 7 L32 12 Q28 12 25 15"
    : "C30 -25 32 2 25 15";

  p.fur(`M-30 -5 C-19 -26 12 -57 22 -43 ${edge} L13 32Z`, "", () => {
    p.paint("M-24 -5 C-4 -29 15 -49 19 -35 Q26 -24 24 12Z", p.wash(-3, -40, 15, -4, "#ffeaba", "#fff2e3"));
    p.paint("M-14 -10 Q14 -48 18 -30 Q22 -15 19 9Z", p.wash(18, -33, 5, 1, "#c36862", "#ff9e95", "#ffc8ad"), 1.3, "#bd5e3c99");
    p.paint("M2 -18 Q12 -28 16 -29 Q10 -26 2 -18 M14 -10 Q19 -8 18 0 Q16 -7 14 -10", "#ffdcc6");

    if (coat.fluffy) {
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
    p.paint("M4 -16 C30 -27 45 13 40 34 Q38 16 33 11 L34 20 Q24 -10 4 -16", "#fff1b84d");
    p.paint("M12 32 Q21 53 14 57 Q23 55 24 42 Q27 54 20 63 Q35 60 39 36 Q40 52 34 58 Q44 53 45 36 Q43 62 31 63 Q13 72 12 32", "#ffe5bc41");
    p.line("M20 -7 Q32 3 33 17 M8 34 Q12 54 9 55 M38 32 Q39 49 29 54", "#ffe5ad57", 1.3);
    p.paint("M20 1 Q31 27 25 41 Q28 23 20 1 M13 13 Q20 26 20 43 Q19 22 13 13", "#80402d4f");
  }, 72, coat.ink);
}

/**
 * 猫耳根藏到脸后，犬耳沿面颊两侧垂落。
 * @param p 当前角色。
 * @param cat 猫或狗的耳形。
 * @param twitch 耳根摆角。
 * @param turn 头部转向行走方向的比例。
 * @param far 是否仅画被脸遮住的远侧犬耳。
 * @returns {void} 无返回值。
 */
export default function drawEars(p: Painter, cat: boolean, twitch: number, turn = 0, far = false): void {
  const {
    ctx
  } = p;

  for (const side of [
    -1,
    1
  ]) {
    if (!cat && turn && far !== (side > 0)) {
      continue;
    }

    ctx.save();
    ctx.translate((cat ? 51 : 53) * side + (side > 0 ? 9 : 14) * turn, cat ? -39 : -41);
    ctx.scale(side * (side > 0 ? 1 - 0.23 * turn : 1), 1);
    ctx.rotate(twitch * (side > 0 ? 1 : -0.45));

    if (cat) {
      kitten(p);
    } else {
      puppy(p);
    }

    ctx.restore();
  }
}
