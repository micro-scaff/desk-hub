import type Painter from "./Painter";

/**
 * 猫尾以长弧弯起，犬尾向外蓬松，尾根固定在后腿下方。
 * @param p 当前角色。
 * @param cat 是否绘制猫尾。
 * @param wag 尾部转动量。
 * @returns {void} 无返回值。
 */
export default function drawTail(p: Painter, cat: boolean, wag: number): void {
  const {
    ctx, coat
  } = p;

  ctx.save();
  ctx.translate(-42, 15);
  ctx.rotate(wag * (cat ? 0.075 : 0.12));

  if (!cat) {
    ctx.scale(1, 0.81);
  }

  const edge = coat.fluffy ? "Q-73 4 -67 -2 L-71 -6 Q-69 -11 -69 -18" : "Q-70 -4 -69 -18";

  const tip = cat
    ? "C-76 -69 -28 -69 -30 -37 Q-30 -30 -33 -23"
    : "C-69 -53 -48 -74 -27 -56 Q-19 -49 -28 -43 Q-24 -35 -33 -23";

  p.fur(`M19 26 C-9 46 -54 36 -66 8 ${edge} ${tip} Q-40 5 17 1Z`, p.marks.tail, () => {
    if (coat.tip) {
      p.paint("M-80 -70 H-8 V-26 Q-33 -26 -39 -21 L-39 -25 Q-45 -24 -51 -19 L-51 -22 Q-64 -20 -73 -13Z", coat.tip);
    }

    p.glow(-58, -42, 22, 32, "#fff6cb8a");
    p.paint("M-47 -48 Q-64 -41 -61 -21 L-58 -25 Q-56 -32 -51 -34 Q-49 -39 -45 -40 L-50 -39Z", "#fffdf6aa");
    p.paint("M-80 -62 H0 V42 H-80Z", p.wash(-63, -29, -20, 38, "#fff9dd24", "#d25d2227", "#78322558"));
    p.paint("M-66 -23 Q-64 16 -28 21 L-37 22 Q-17 31 9 25 L7 46 H-79 V-23Z", "#a04b282f");
    p.line("M-59 -9 Q-55 4 -45 10 M-56 -14 Q-55 -6 -50 -1 M-65 -30 Q-64 -40 -56 -43", "#fff4c469", 1.5);
  }, 74);
  ctx.restore();
}
