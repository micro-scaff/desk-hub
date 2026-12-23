import type poseFrame from "../../../utils/poseFrame";
import type IAvatarProps from "../../contracts/IAvatarProps";
import drawBody from "./drawBody";
import drawHead from "./drawHead";
import type Painter from "./Painter";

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
    stride, hop, nod, rest, stretch, pet, breathe
  } = motion;

  ctx.setTransform(size / 256, 0, 0, size / 256, 0, 0);
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (props.facing === "left") {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }

  p.oval(119, 239, 85, 10, "#5d2b292f");
  ctx.save();
  const drop = 3 * Math.abs(stride) + 13 * hop;

  ctx.translate(0, -drop);
  drawBody(p, cat, motion);
  ctx.save();
  ctx.translate(136 + 9 * nod + 9 * stretch, 106 + 40 * nod + 63 * rest + 52 * stretch - 2 * breathe - stage * 2);
  ctx.rotate(-pet * 0.14 + nod * 0.09 + stretch * 0.08);
  const scale = 1 - 0.046 * stage;

  ctx.scale(scale, scale);
  drawHead(p, cat, motion.open, motion.ear);
  ctx.restore();
  ctx.restore();

  if (motion.feed > 0.01) {
    ctx.globalAlpha = motion.feed;
    p.paint("M143 221 H231 L220 242 Q186 249 154 242Z", "#e38771", 3);
    p.oval(187, 221, 44, 9, "#ffdcc6", 3);
    p.oval(187, 222, 35, 6, "#9c603b");
    p.oval(187, 235, 6, 5, "#fff5cf");
  }

  if (pet > 0.01) {
    ctx.globalAlpha = pet;
    p.paint("M215 39 C186 22 211 8 216 20 C231 2 245 21 215 39", "#ee7183", 2.5, "#fff");
  }

  ctx.restore();
}
