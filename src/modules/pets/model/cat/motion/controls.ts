/** 将预览面板的手动输入最后叠加到动画，并约束各关节可转动范围。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";

const unit = [
  "eyeL",
  "eyeR",
  "mouth",
  "meow",
  "yawn",
  "swallow",
  "tongue",
  "paw",
  "scratch",
  "blush",
  "sit",
  "lie",
  "stretch",
  "feed",
  "roll"
];

const signed = [
  "yaw",
  "pitch",
  "gazeX",
  "gazeY",
  "earL",
  "earR",
  "tail",
  "tip",
  "spine",
  "breath"
];

/**
 * 仅覆盖预览者已调整的部位，其余关节继续运转。
 * @param p 当前骨架参数。
 * @param debug 调试面板各关节的独立参数。
 * @returns {void} 无返回值。
 */
export default function controls(p: Record<string, number>, debug: IAvatarProps["catDebug"]): void {
  if (debug) {
    p.yaw = debug.head ?? p.yaw;
    p.gazeX = debug.eyes ?? p.gazeX;
    p.eyeL = debug.open ?? p.eyeL;
    p.eyeR = debug.open ?? p.eyeR;
    p.mouth = debug.mouth ?? p.mouth;
    p.tail = debug.tail ?? p.tail;
    p.paw = debug.paw ?? p.paw;

    if (debug.head !== undefined) {
      p.tilt = 12 * debug.head;
      p.headX = 5 * debug.head;
    }

    if (debug.tail !== undefined) {
      p.tip = .84 * debug.tail;
    }
  }

  for (const key of unit) {
    p[key] = Math.min(1, Math.max(0, p[key]));
  }

  for (const key of signed) {
    p[key] = Math.min(1, Math.max(-1, p[key]));
  }
}
