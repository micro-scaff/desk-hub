/** 让桌宠随光标转头、回应招手，或在近处停留时主动蹭手。 */

import type {
  IPoint
} from "@/shared/utils/geometry";

import type ICue from "../stage/ICue";
import type IActor from "../stage/IActor";

/**
 * 将目标限制在几个身位内，靠近时让出真实鼠标点击空间。
 * @param actor 当前角色。
 * @param point 指针位置。
 * @param margin 预留身位。
 * @returns 目标相对位移和面朝方向。
 */
export default function nearby(actor: IActor, point: IPoint, margin = .76): Required<Pick<ICue, "dx" | "dy" | "facing">> {
  const x = point.x - actor.x;

  const y = point.y - actor.y;

  const length = Math.max(1, Math.hypot(x, y));

  const scale = actor.movable ? Math.max(0, Math.min(length - margin * actor.size, actor.size * 2.5)) / length : 0;

  const facing: "left" | "right" = x < 0 ? "left" : "right";

  return {
    dx: x * scale,
    dy: y * scale,
    facing
  };
}
