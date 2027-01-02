/** 对猫科前肢和后肢分别取肘、膝弯曲方向，腕跗独立，保留转角约束。 */
import type skeleton from "./skeleton";
import target from "./target";

type TPoint = [number, number];

interface IChain extends ReturnType<typeof target> {
  hinge: TPoint;
  ankle: TPoint;
  angle: number;
  bend: number;
  hock: number;
}

/**
 * 正向运动学，将关节角和沿骨骼的长度投影到画面。
 * @param start 上一级关节中心。
 * @param angle 以垂直向下为零，向前转为正的弧度。
 * @param length 当前骨段可见长度。
 * @returns 子关节的位置。
 */
function forward(start: TPoint, angle: number, length: number): TPoint {
  return [
    start[0] + length * Math.sin(angle),
    start[1] + length * Math.cos(angle)
  ];
}

/**
 * 先求独立腕跗的着地角，再由末端反求两段长骨，正向重建整条骨链。
 * 近侧前肘朝后、膝盖朝前。大幅收折和透视时，通过调整可见长度避免反关节。
 * @param rig 当前姿态的骨架。
 * @param leg 四肢代号。
 * @returns 从肩至前掌或从髋至后掌的完整关节位置及方向。
 */
export default function solve(rig: ReturnType<typeof skeleton>, leg: string): IChain {
  const foot = target(rig, leg);

  const {
    p, spec, flip
  } = rig;

  const {
    root, end, lift, tilt, pressure, grip
  } = foot;

  const front = leg[0] === "F";

  const sign = front ? 1 : -1;

  const upper = front ? spec.upperArm : spec.thigh;

  const lower = front ? spec.forearm : spec.shin;

  const length = front ? spec.wrist : spec.ankle * .74;

  const distance = Math.hypot(end[0] - root[0], end[1] - root[1]);

  const base = Math.atan2(end[0] - root[0], end[1] - root[1]);

  const tucked = Math.min(1, lift / 24 + grip + flip);

  const toe = (front ? .19 : .57) + pressure * .08 + (front ? -.69 : -.43) * tilt;

  const freeWrist = Math.max(-1.06, Math.min(1.21, toe + base * .26 + tucked * .18));

  // 抬到肩上方时，整条腿会跨过正负半圈的角度分界，跗骨随抬腿方向整体转动。
  const wrist = freeWrist + (base - freeWrist) * Math.min(1, (grip + flip) * 3);

  const hand = length * Math.min(1, distance / (front ? 49 : 58));

  const desired = forward(end, wrist, -hand);

  const dx = desired[0] - root[0];

  const dy = desired[1] - root[1];

  const reach = Math.hypot(dx, dy);

  const cos = (reach * reach - upper * upper - lower * lower) / (2 * upper * lower);

  const max = front ? 2.28 : 2.37;

  const min = front ? .14 : .23;

  const interior = Math.acos(Math.min(1, Math.max(-1, cos)));

  const knee = Math.max(min, Math.min(max, interior));

  const bend = sign * knee;

  const span = Math.sqrt(upper ** 2 + lower ** 2 + 2 * upper * lower * Math.cos(knee));

  const scale = reach / span;

  const shoulder = Math.atan2(dx, dy) - Math.atan2(lower * Math.sin(bend), upper + lower * Math.cos(bend));

  // 弯腕发生在回收阶段，落地时把完整控制权还给足底定位。
  const flight = Math.min(1, p.drag + p.sprint * lift / 34) * (1 - grip);

  const free = flight * .078 * p[`ParamDrive${leg}`];

  const angle = shoulder + free;

  const hinge = forward(root, angle, upper * scale);

  const ankle = forward(hinge, angle + bend, lower * scale);

  const hock = wrist + free;

  const paw = forward(ankle, hock, hand);

  return {
    ...foot,
    end: paw,
    hinge,
    ankle,
    angle,
    bend,
    hock
  };
}
