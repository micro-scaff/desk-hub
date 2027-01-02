/** 在头部局部坐标中装配耳朵和五官。 */
import type poseFrame from "../../avatar/poseFrame";
import type Painter from "./Painter";
import drawEars from "./drawEars";
import drawEyes from "./drawEyes";
import drawMuzzle from "./drawMuzzle";

function outline(cat: boolean, fluffy: boolean): string {
  const top = cat
    ? "M-84 2 C-81 -51 -42 -65 0 -65 C42 -65 81 -52 84 2"
    : "M-80 2 C-81 -47 -52 -66 -18 -67 Q-3 -77 14 -67 C52 -65 79 -42 80 2";

  if (!fluffy) {
    return `${top} C99 87 -99 87 -${cat ? 84 : 80} 2Z`;
  }

  const edge = cat
    ? "Q87 13 92 16 L87 18 Q88 25 94 28 Q90 31 85 31 L88 37 L80 36 Q74 45 64 48 L65 51"
    : "Q87 8 84 15 Q92 24 85 28 Q89 33 81 36 Q80 43 72 44 Q71 49 65 51";

  const mirror = cat
    ? "L-66 48 Q-76 44 -80 37 L-89 38 L-85 31 Q-92 30 -94 27 Q-87 22 -87 16 L-92 15 Q-87 13 -84 2"
    : "Q-76 48 -74 43 Q-85 43 -82 35 Q-92 30 -85 24 Q-91 16 -84 13 L-80 2";

  return `${top} ${edge} C22 73 -38 68 -65 51 ${mirror}Z`;
}

function highlights(p: Painter, cat: boolean): void {
  const {
    ctx, coat
  } = p;

  p.glow(-26, -43, 83, 56, "#fff8ca8c");
  p.glow(0, 3, 56, 60, "#fff0b786");
  p.glow(21, -9, 60, 46, "#fffad434");
  p.glow(-59, 21, 33, 30, "#ff947b44");
  p.glow(51, 22, 34, 29, "#f8826149");
  p.paint("M-90 32 Q-62 35 -53 32 L-55 29 C-38 36 -27 23 -19 14 Q-1 -9 19 14 Q31 32 54 30 L52 33 Q75 35 90 29 L83 65 H-90Z", p.wash(0, 9, 0, 65, "#fff8e994", "#fff8eb", "#fff0db"));
  p.paint("M-99 -80H99V75H-99Z", p.wash(-20, -48, 12, 62, "#ffe0ba28", "#ffde9500", "#cc662433"));

  for (const side of [
    -1,
    1
  ]) {
    ctx.save();
    ctx.scale(side, 1);
    p.paint("M67 -31 Q79 -11 79 7 Q75 2 72 1 Q80 17 84 14 Q83 21 81 22 L89 27 L80 27 Q81 33 82 35 Q78 33 73 34 Q57 54 11 59 Q62 62 94 37 V-17Z", "#92463726");
    p.paint("M63 42 Q79 34 78 29 Q82 31 87 27 Q77 23 73 18 Q75 23 75 25 L67 21 Q70 29 65 29 L59 28 Q68 35 49 39Z", "#ffedc95c");

    if (coat.fluffy) {
      p.paint("M11 -52 Q16 -51 19 -45 L15 -46 Q18 -44 21 -39 Q15 -40 11 -47 L14 -46 Z M49 -35 Q58 -31 62 -23 L58 -25 L61 -18 Q54 -20 49 -35", "#fff8de5e");
      p.line("M71 9 L75 14 M66 13 L70 16 M53 40 L61 38 M50 44 L56 43", "#fffef2ba", 1.15);
    }

    ctx.restore();
  }

  p.paint("M-68 39 Q-24 61 8 55 Q54 54 73 39 Q58 55 16 61 Q-42 67 -68 39", "#b9693b18");
  p.glow(-12, 44, 56, 17, "#fffae6bb");
  p.paint("M-67 -27 Q-50 -56 -16 -55 Q-37 -52 -46 -44 L-40 -45 Q-57 -39 -67 -27", "#fff6dc5f");

  if (!cat && coat.pattern === "patch" && coat.intensity > 0) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, coat.intensity / 60);
    p.paint("M-24 17 C-20 2 -6 -6 -9 -38 L-5 -34 Q-2 -50 5 -57 Q0 -42 11 -33 L7 -35 Q7 -3 23 14Z", p.wash(0, -60, 0, 12, "#fff8dc55", "#fff1d5cb", "#fff9e7"));
    ctx.restore();
  }
}

/**
 * 将耳根、面颊与五官绑定在头部局部坐标内。
 * @param p 当前角色。
 * @param cat 猫咪或垂耳犬。
 * @param motion 含眨眼、伸展及睡眠的动作权重。
 * @param follow 由脚步和跳跃带动的耳尖回弹量。
 * @returns {void} 无返回值。
 */
export default function drawHead(p: Painter, cat: boolean, motion: ReturnType<typeof poseFrame>, follow: number): void {
  const {
    ctx
  } = p;

  const turn = motion.run > 0.01 ? motion.run : 0;

  const ears = motion.ear + 0.15 * motion.nuzzle + 0.07 * motion.gaze;

  if (cat || turn) {
    drawEars(p, cat, ears, turn, true, follow);
  }

  p.fur(outline(cat, p.coat.fluffy), p.marks.head, () => {
    highlights(p, cat);

    if (!cat) {
      p.glow(-71, -10, 29, 59, "#8131219d");
      p.glow(71, -10, 29, 59, "#8131219d");
    }
  }, 97);

  if (!cat) {
    drawEars(p, false, ears, turn, false, follow);
  }

  if (p.coat.fluffy) {
    p.paint(
        cat
          ? "M-13 -59 Q-9 -66 4 -70 L1 -65 Q7 -68 17 -64 Q13 -63 11 -58"
          : "M-20 -59 Q-8 -78 9 -73 L5 -70 Q17 -73 23 -67 Q16 -68 14 -61",
        p.wash(0, -73, 0, -57, p.coat.base, `${p.coat.base}00`)
    );
    p.line(cat
      ? "M-12 -62 Q-9 -67 4 -70 L1 -65 Q7 -68 17 -64"
      : "M-17 -64 Q-8 -78 9 -73 L5 -70 Q17 -73 23 -67", "#7d432db0", 1.6);
  }

  ctx.save();
  ctx.translate((cat ? 5 : 1) + (cat ? 28 : 33) * turn + 3 * motion.nuzzle + 4 * motion.gaze, 1 + 2 * motion.nod - 3 * motion.pet);
  drawEyes(p, cat, motion, turn);
  drawMuzzle(p, cat, motion, turn);
  ctx.restore();
}
