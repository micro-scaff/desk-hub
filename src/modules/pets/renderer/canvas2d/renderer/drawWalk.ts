/** 组合侧身行走时的前后肢和躯干图层。 */
import type poseFrame from "../../avatar/poseFrame";
import type walkCycle from "../../avatar/walkCycle";
import type Painter from "./Painter";
import drawWalkLeg from "./drawWalkLeg";

function side(p: Painter, cycle: ReturnType<typeof walkCycle>, run: number): void {
  const {
    ctx, coat
  } = p;

  ctx.save();
  ctx.translate(121 - 4 * run, cycle.bob + 182 - 13 * run);
  ctx.rotate(cycle.pitch);
  ctx.scale(0.84 + 0.16 * run, 1.23 - 0.23 * run);
  p.fur("M-70 6 C-72 -28 -38 -38 -13 -37 C18 -36 53 -57 65 -16 Q81 21 46 34 Q11 43 -22 37 Q-67 37 -70 6Z", p.marks.torso, () => {
    if (coat.belly) {
      p.paint("M-52 35 Q-23 22 -18 24 L-21 21 Q7 27 22 16 Q42 6 60 10 V49 H-56Z", coat.belly);
    }

    p.glow(-36, -28, 51, 32, "#fff5b9a1");
    p.glow(22, -15, 60, 33, "#6b2e2385");
    p.glow(-30, 35, 78, 20, "#a965425b");
    p.glow(44, -17, 45, 33, "#823a2375");
    p.paint("M-55 -18 Q-36 -31 -15 -28 L-21 -25 Q-12 -26 -5 -21 Q-30 -25 -55 -12Z", "#fff6cc70");
    p.line("M-48 9 Q-41 15 -32 14 M-32 18 L-27 19 M-9 20 Q-1 22 7 18", "#fff6d589", 1.4);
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
 * 侧身行进时分层绘制四肢，肩髋跟随身体转动，落脚点保持独立。
 * @param p 当前角色。
 * @param motion 含正弦步态和余弦抬脚相位的动作权重。
 * @param cycle 当前帧的步态与身体起伏。
 * @returns {void} 无返回值。
 */
export default function drawWalk(p: Painter, motion: ReturnType<typeof poseFrame>, cycle: ReturnType<typeof walkCycle>): void {
  const {
    run
  } = motion;

  const pair = (near: boolean): void => {
    for (const fore of [
      false,
      true
    ]) {
      const top = 194 - 24 * run + cycle.bob + (fore ? 37 : -36) * cycle.pitch;

      drawWalkLeg(p, fore, near, top, cycle.step(fore, near), run);
    }
  };

  pair(false);
  side(p, cycle, run);
  pair(true);
}
