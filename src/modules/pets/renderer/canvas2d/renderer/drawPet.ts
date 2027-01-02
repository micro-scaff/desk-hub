/** 按动作和朝向组合二维形象的绘制顺序。 */
import type poseFrame from "../../avatar/poseFrame";
import type IAvatarProps from "../../avatar/IAvatarProps";
import walkCycle from "../../avatar/walkCycle";
import drawBody from "./drawBody";
import drawBall from "./drawBall";
import drawBowl from "./drawBowl";
import drawHead from "./drawHead";
import drawPad from "./drawPad";
import type Painter from "./Painter";
import drawWalk from "./drawWalk";
import drawTail from "./drawTail";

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
    run, stride, hop, nod, rest, stretch, pet, breathe, nuzzle, roll, gaze, crouch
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

  const cycle = walkCycle(motion);

  const look = gaze * Math.abs(gaze);

  ctx.save();

  // 以地面为支点缓冲，离地后仍保留地面的投影。
  ctx.translate(128, 242 - 11 * hop);
  ctx.scale(1 + 0.028 * crouch, 1 - 0.058 * crouch);
  ctx.translate(-128, -242);

  // 坐下和行进时尾根始终跟随同一个髋部锚点。
  ctx.save();
  ctx.translate(
      79 - 11 * run - 34 * roll + 14.7 * Math.max(0, roll),
      197 - 50 * run + cycle.bob - 42 * cycle.pitch + 14 * rest + 7 * stretch - 21 * curl
  );
  ctx.scale(1 - 0.16 * run - 0.35 * Math.max(0, roll), 1 + 0.08 * run);
  ctx.rotate(0.84 * run + 0.07 * stride);
  drawTail(p, cat, motion.wag, motion.tip);
  ctx.restore();

  if (run >= 0.36) {
    drawWalk(p, motion, cycle);
  } else {
    drawBody(p, motion, cycle);
  }

  ctx.save();
  ctx.translate(
      131 + 10 * nod + 10 * stretch + 32 * run + 6 * nuzzle - 3 * curl + 23 * roll + 3.5 * look,
      110 + (45 + 4.5 * stage) * nod + 59 * rest + 47 * stretch - 2 * breathe * (1 - motion.lick) - stage * 2
        + cycle.head - 12 * curl - 3 * Math.abs(nuzzle) - 1.5 * Math.abs(look)
  );

  ctx.rotate((cat ? -0.035 : 0.067) * (1 - curl) - nuzzle * 0.21 + nod * 0.04 + stretch * 0.05
    + 0.025 * stride + (cat ? 0.045 : -0.036) * run + 0.96 * roll + 0.06 * look - 0.047 * hop);
  const scale = (1 - 0.046 * stage) * (1 - 0.196 * run - 0.11 * curl - 0.022 * hop);

  ctx.scale(scale, scale);
  drawHead(p, cat, motion, cycle.follow + 0.68 * hop - 0.5 * crouch);
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "destination-over";
  ctx.globalAlpha = 1 - 0.48 * hop;
  p.glow(122 + 5 * run, 239, 102 - 18 * hop + 4 * crouch, 14 - 3 * hop, "#662f315e");
  ctx.restore();

  // 沿脸颊边缘收起前爪，托住侧卧时的下巴。
  if (rest > 0.5 && run < 0.5) {
    for (const side of [
      -1,
      1
    ]) {
      ctx.save();
      ctx.globalAlpha = (2 * rest - 1) * (1 - 2 * run);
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

  if (motion.play > 0.01) {
    ctx.globalAlpha = motion.play;
    drawBall(p, motion.bat);
  }

  if (pet > 0.01 && props.preview) {
    ctx.globalAlpha = pet;
    p.paint("M215 39 C186 22 211 8 216 20 C231 2 245 21 215 39", "#ee7183", 2.5, "#fff");
  }

  ctx.restore();
}
