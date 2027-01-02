/** 先绕肩髋摆动，再以肘膝补偿趾尖高度，减少掌背拉伸。 */
import type IPart from "../types/IPart";

/**
 * 根据动作原画的骨长和本帧目标落脚点求出转角与有限的屈伸量。
 * @param parent 躯干的局部投影。
 * @param bone 肩髋根部和足端的原画坐标。
 * @param radius 肌肉与毛发的影响半径。
 * @param drive 物种步幅、抬脚、脚掌俯仰及膝部弯曲。
 * @returns 交给局部骨链的位移、摆动角度、弯曲和脚掌角度。
 */
export default function actionLeg(parent: IPart["point"], bone: number[], radius: number, drive: number[]): number[] {
  const [
    x,
    y,
    toe,
    floor
  ] = bone;

  const [
    shift = 0,
    lift = 0,
    tilt = 0,
    bend = 0
  ] = drive;

  const [
    rx,
    ry
  ] = parent(x, y);

  const [
    px,
    py
  ] = parent(toe, floor);

  const dx = px - rx;

  const dy = py - ry;

  const length = Math.max(1, Math.hypot(dx, dy));

  // 原画中伸向前方的悬足在承重时先向腹部回收，再落地。
  const high = Math.max(0, 224 - floor);

  const raised = Math.min(1, high / 21);

  const tuck = Math.min(.56, high / length) * Math.max(0, 1 + lift / 21);

  const tx = toe - rx + shift - tuck * dx;

  const ty = Math.min(231, floor + .67 * length) + lift - ry;

  const swing = Math.atan2(dx * ty - dy * tx, dx * tx + dy * ty);

  const limit = Math.min(.64 + raised * .29, radius * (1.14 + raised * .63) / length);

  const angle = swing / (1 + (swing / limit) ** 4) ** .25;

  const reach = Math.hypot(tx, ty) - length;

  const joint = Math.min(radius * .54, length * .207);

  const extension = joint * Math.tanh(reach / joint) / length;

  const arc = angle * 180 / Math.PI;

  return [
    (dx * Math.cos(angle) - dy * Math.sin(angle)) * extension,
    (dx * Math.sin(angle) + dy * Math.cos(angle)) * extension,
    arc,
    bend - extension * length * Math.tanh(dx / 7) * .19,
    tilt + (.43 + .39 * raised) * arc
  ];
}
