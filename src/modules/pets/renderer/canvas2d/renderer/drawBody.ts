/** 按躯干姿态和四肢位置绘制身体及毛色分区。 */
import type poseFrame from "../../avatar/poseFrame";
import type walkCycle from "../../avatar/walkCycle";
import type Painter from "./Painter";
import drawPad from "./drawPad";

function hind(p: Painter, side: number, motion: ReturnType<typeof poseFrame>, cycle: ReturnType<typeof walkCycle>): void {
  const {
    ctx
  } = p;

  const {
    roll, rest, stretch, run
  } = motion;

  const curl = Math.abs(roll);

  const step = cycle.step(side > 0, false);

  ctx.save();
  ctx.translate(
      (56 - 49 * curl) * side - 34 * roll + step.distance + (side < 0 ? 17 * run : 0),
      24 - 10 * rest - 8 * stretch - 11 * curl + 22 * side * roll + 17 * run - step.lift * 15
  );
  ctx.scale(side * (1 - 0.4 * run), 1 - 0.16 * rest - 0.65 * run);
  ctx.rotate(-0.12 + side * 0.32 * roll);
  p.fur("M-29 16 C-33 -20 -2 -39 17 -14 Q29 -1 23 15 Q22 31 1 33 Q-19 36 -29 16", "", () => {
    p.glow(0, -7, 27, 23, "#fff7c48c");
    p.paint("M-35 -30 H34 V43 H-35Z", p.wash(0, -16, -20, 28, "#ea843100", "#9f472857"));
  }, 38);
  ctx.translate(0, 38 * run);
  ctx.scale(1, 1 - 1.2 * run);
  ctx.globalAlpha *= 1 - run * 2.5;
  drawPad(p);
  ctx.restore();
}

function paw(p: Painter, side: number): void {
  const {
    coat
  } = p;

  p.glow(0, 28, 26, 26, "#83402272");
  p.fur("M-13 -9 C-10 -21 10 -24 15 -11 Q24 6 14 27 C24 35 19 49 7 49 Q2 52 -5 49 C-19 50 -25 36 -15 29 Q-14 6 -12 -9", "", () => {
    if (coat.paws) {
      p.paint("M-23 28 Q-11 19 -5 23 L-7 20 Q1 19 5 23 L4 20 Q10 20 22 28 V54 H-23Z", coat.paws);
    }

    p.paint("M-24 -24 H24 V55 H-24Z", p.wash(-18 * side, 2, 17 * side, 7, "#fff3c447", "#ef844500", "#9f3a282f"));
    p.glow(0, -16, 35, 28, "#7f3d2d69");
    p.glow(1, 44, 24, 11, "#f47e6326");
    p.paint("M-12 12 Q-5 16 3 14 Q-3 19 -13 15 M11 17 Q9 15 11 10 Q11 13 14 17", "#fda66752");
    p.paint("M14 -3 Q22 19 12 30 Q15 43 10 49 L24 49 V-6Z", "#9f4b3029");
    p.glow(-4 * side, 33, 18, 12, "#fffef2ae");
    p.paint("M-6 51 Q-10 46 -5 40 Q-7 47 -3 50 M7 50 Q11 46 6 40 Q8 46 4 50", "#986547ce");
    p.line("M-8 29 Q-11 30 -12 33 M-12 36 L-13 37", "#fffff4c7", 1.7);
  }, 52, coat.base, p.wash(0, -10, 0, 36, "#8c3f2d00", "#84433569", "#673222cc"));
}

function torso(p: Painter): void {
  const {
    coat
  } = p;

  p.fur("M-58 9 C-54 -91 56 -82 58 7 Q62 53 5 56 Q-55 58 -58 9", p.marks.torso, () => {
    if (coat.belly) {
      p.oval(10, 34, 37, 37, coat.belly);
    }

    p.glow(-2, 53, 56, 27, "#a9684d54");
    p.glow(32, -7, 34, 23, "#ae582548");
    p.glow(-40, -9, 26, 23, "#85472b38");
    p.line("M-41 6 Q-40 14 -35 18 M44 11 L42 16", "#fff6b75c", 2);
    p.glow(4, -33, 83, 48, "#753228a3");
  }, 63);
}

/**
 * 身体的局部坐标原点在胸口，四肢各自绕肩及胯活动。
 * @param p 当前角色。
 * @param motion 姿态及动作权重。
 * @param cycle 起步和坐下时各脚掌的落点。
 * @returns {void} 无返回值。
 */
export default function drawBody(p: Painter, motion: ReturnType<typeof poseFrame>, cycle: ReturnType<typeof walkCycle>): void {
  const {
    ctx
  } = p;

  const {
    run, rest, stretch, breathe, play, hop, roll, nuzzle
  } = motion;

  const curl = Math.abs(roll);

  ctx.save();
  ctx.translate(121 - 34 * roll, 182 + 17 * rest + 7 * stretch - 10 * curl);

  // 翻身时后腿从身体两侧抬到腹前，交接时只混合被躯干遮住的部分。
  const raised = Math.min(1, curl * 4);

  if (raised < 1) {
    hind(p, -1, motion, cycle);
    hind(p, 1, motion, cycle);
  }

  ctx.save();
  ctx.translate(2 * nuzzle - 4 * run, -breathe - 13 * run + cycle.bob);
  ctx.rotate(stretch * 0.23 + 1.13 * roll + 0.045 * nuzzle);
  ctx.scale(1 + 0.18 * rest + 0.08 * stretch - 0.22 * curl, 1 - 0.35 * rest - 0.16 * stretch + 0.26 * curl - 0.69 * run);
  torso(p);
  ctx.restore();

  if (raised > 0) {
    ctx.save();
    ctx.globalAlpha = raised;
    hind(p, -1, motion, cycle);
    hind(p, 1, motion, cycle);
    ctx.restore();
  }

  for (const side of [
    -1,
    1
  ]) {
    ctx.save();
    const reach = side > 0 ? 0.34 * play + 0.94 * hop : -0.37 * hop;

    const knead = Math.max(0, side * nuzzle) * (1 - rest);

    const step = cycle.step(side > 0, true);

    ctx.globalAlpha = Math.min(1, 2 * (1 - rest));
    ctx.translate(step.distance + side * run * 16, -step.lift * 19 - 5 * run);
    ctx.translate(6 + side * (28 + 5 * rest - 27 * curl) + stretch * 8 + 11 * roll, 13 + 13 * rest - 4 * stretch - 28 * curl + side * 21 * roll - 6 * knead);
    ctx.rotate(0.14 * side - 0.87 * stretch - reach - 0.73 * roll - side * 0.22 * knead);
    ctx.scale(side, 1 - rest * 0.6 + stretch * 0.1);
    paw(p, side);
    ctx.restore();
  }

  if (p.coat.chest) {
    ctx.save();
    ctx.translate(5 + 21 * roll + 2 * nuzzle + 63 * run, -3 - breathe - 10 * run);
    ctx.rotate(roll * 1.13 + run * 0.4);
    ctx.scale(1 + 0.08 * rest, 1 - 0.35 * rest);
    const ruff = p.coat.fluffy
      ? "Q35 8 29 11 Q26 17 18 17 Q18 19 20 21 Q17 23 10 21 Q7 27 0 28 Q1 25 -1 25 Q-8 29 -16 21 Q-23 22 -25 18 Q-22 18 -22 15 Q-35 14 -34 -9"
      : "Q28 19 0 23 Q-29 18 -34 -9";

    const shape = `M-36 -39 H34 Q36 -19 32 -5 ${ruff}Z`;

    p.glow(4, 15, 47, 20, "#75312980");
    p.paint(shape, p.coat.chest, 0.75, "#9e5c3b55");
    p.clip(shape, () => {
      p.glow(0, -19, 70, 34, "#8a392ca3");
      p.paint("M-25 4 Q-21 11 -13 10 Q-6 17 1 15 Q17 15 25 6 Q20 17 10 17 Q7 22 0 19 Q-11 22 -16 14 Q-21 16 -25 4", "#d7935a46");
      p.line("M-18 -1 Q-14 3 -10 4 M-8 5 L-3 8 M5 7 Q10 6 13 3", "#fffcf0a6", 2);
    });
    ctx.restore();
  }

  ctx.restore();
}
