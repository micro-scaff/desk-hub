import type poseFrame from "../../utils/poseFrame";
import type IAvatarProps from "../../contracts/IAvatarProps";
import drawBody from "./drawBody";
import drawBowl from "./drawBowl";
import drawHead from "./drawHead";
import drawPad from "./drawPad";
import type Painter from "./Painter";
import drawWalk from "./drawWalk";

/**
 * 绘制当前姿态，图案跟随部件，底部锚点与显示比例由宿主固定。
 * @param p 当前实例绘制器。
 * @param props 场景、成长阶段及方向。
 * @param motion 当前帧关节姿态。
 * @param size 画布物理像素宽度。
 * @returns {void} 无返回值。
 */
export default function drawPet(p: Painter, props: IAvatarProps, motion: ReturnType<typeof poseFrame>, size: number): void {
  const {
    ctx
  } = p;

  const {
    stage, kind
  } = props;

  const cat = kind === "cat";

  const {
    run, stride, hop, nod, rest, stretch, pet, breathe, nuzzle, roll
  } = motion;

  const curl = Math.abs(roll);

  ctx.setTransform(size / 256, 0, 0, size / 256, 0, 0);
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (props.facing === "left") {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }

  p.glow(122, 239, 102, 14, "#662f315e");
  ctx.save();
  const walking = run > 0.2;

  const bob = 5 * stride ** 2 - 2 * run;

  ctx.translate(0, -10 * hop);

  if (walking) {
    drawWalk(p, cat, motion, bob);
  } else {
    drawBody(p, cat, motion);
  }

  ctx.save();
  ctx.translate(
      131 + 10 * nod + 10 * stretch + 34 * run + 6 * nuzzle - 3 * curl + 23 * roll,
      110 + (45 + 4.5 * stage) * nod + 59 * rest + 47 * stretch - 2 * breathe * (1 - motion.lick) - stage * 2 + bob - 12 * curl - 3 * Math.abs(nuzzle)
  );

  ctx.rotate((cat ? -0.035 : 0.067) * (1 - curl) - nuzzle * 0.21 + nod * 0.04 + stretch * 0.05
    + 0.025 * stride + (cat ? 0.045 : -0.036) * run + 0.96 * roll);
  const scale = (1 - 0.046 * stage) * (1 - 0.196 * run - 0.11 * curl);

  ctx.scale(scale, scale);
  drawHead(p, cat, motion);
  ctx.restore();
  ctx.restore();

  // 沿脸颊边缘收起前爪，托住侧卧时的下巴。
  if (rest > 0.5 && !walking) {
    for (const side of [
      -1,
      1
    ]) {
      ctx.save();
      ctx.globalAlpha = 2 * rest - 1;
      ctx.translate(127 - 20 * roll + side * (28 - 21 * curl), 222 - 24 * curl + side * 21 * roll);
      ctx.rotate(0.45 * roll);
      ctx.scale(side * 0.83, 0.69 + 0.13 * curl);
      drawPad(p);
      ctx.restore();
    }
  }

  if (motion.feed > 0.01) {
    ctx.globalAlpha = motion.feed;
    drawBowl(p);
  }

  if (pet > 0.01 && props.preview) {
    ctx.globalAlpha = pet;
    p.paint("M215 39 C186 22 211 8 216 20 C231 2 245 21 215 39", "#ee7183", 2.5, "#fff");
  }

  ctx.restore();
}
