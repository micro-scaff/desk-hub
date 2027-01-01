/**
 * 捉迷藏与影子追逐的每次躲避，共用工作区边界和不可移动角色的原地替代动作。
 */
import {
  MousePointer2
} from "lucide-react";

import {
  clamp
} from "@/shared/utils/geometry";
import type {
  IPoint
} from "@/shared/utils/geometry";

import type IActor from "../stage/IActor";
import type Scene from "../stage/Scene";

/**
 * 根据当前指针选择下一处藏身点或逃跑方向，输出下一轮追踪使用的目标中心。
 * @param scene 当前互动。
 * @param actor 发起者原位。
 * @param mode 屏幕边缘捉迷藏或叼走指针影子。
 * @param cursor 当前指针。
 * @param previous 上次躲避后的角色中心。
 * @returns 角色新的中心。所有坐标均为工作区像素。
 */
export default function dodge(scene: Scene, actor: IActor, mode: "hide" | "shadow", cursor: IPoint, previous: IPoint): IPoint {
  const {
    x, y, size, movable
  } = actor;

  const radius = size / 2;

  const pose = movable ? "run" : "idle";

  if (mode === "hide") {
    const edge = x < window.innerWidth / 2 ? radius : window.innerWidth - radius;

    const direction = cursor.y > window.innerHeight / 2 ? -1 : 1;

    const target = cursor.y + size * 1.7 * direction;

    const dx = movable ? edge - x : 0;

    const dy = movable ? clamp(target, radius, window.innerHeight - radius) - y : 0;

    scene.act(actor, 0, 820, {
      pose,
      dx,
      dy
    });
    scene.act(actor, 820, 1100, {
      dx,
      dy,
      effect: "peek",
      gesture: "wink",
      edge: movable ? (edge > radius ? "right" : "left") : undefined,
      tilt: edge > radius ? -17 : 17
    });

    return {
      x: x + dx,
      y: y + dy
    };
  }

  // 已经被逼到边缘时掉头，影子始终和角色保持相同的位移量。
  const distance = size * 1.6 * (previous.x > cursor.x ? 1 : -1);

  const next = previous.x + distance;

  const target = next < radius || next > window.innerWidth - radius ? previous.x - distance : next;

  const dx = movable ? clamp(target, radius, window.innerWidth - radius) - x : 0;

  const mouth = y - size * .22;

  scene.act(actor, 0, 660, {
    dx,
    pose,
    effect: "bounce"
  });
  scene.prop(MousePointer2, 0, 660, {
    x: previous.x,
    y: mouth
  }, {
    x: x + dx,
    y: mouth
  }, "#9266ce", 22);
  scene.act(actor, 660, 1120, {
    dx,
    pose: "idle",
    effect: "sway"
  });

  return {
    x: x + dx,
    y
  };
}
