/**
 * 赠礼前的寻找、取回动作与面板出现位置共用同一段位移。
 */
import {
  clamp
} from "@/shared/utils/geometry";

import nearby from "../behavior/nearby";
import type IActor from "../stage/IActor";
import type Scene from "../stage/Scene";
import type World from "../stage/World";

interface ISpot {
  spot: IActor;
  delay: number;
  target: {
    dx: number;
    dy: number;
  };
}

/**
 * 固定或减少动态时就地献礼，其余角色先朝近侧边缘寻找再靠近指针。
 * @param world 本次互动所在桌面。
 * @param scene 当前演出。
 * @param actor 发起者的起点。
 * @param present 为真时准备赠礼，否则邀请游戏。
 * @returns 出现时的位置、准备时长与角色终点相对偏移。
 */
export default function prepareOffer(world: World, scene: Scene, actor: IActor, present: boolean): ISpot {
  const {
    x, y, size
  } = actor;

  const search = actor.movable && present && !scene.reduced;

  const target = search && world.point ? nearby(actor, world.point, 1.1) : {
    dx: 0,
    dy: 0
  };

  const spot = {
    ...actor,
    x: clamp(x + target.dx, size / 2, window.innerWidth - size / 2),
    y: clamp(y + target.dy, size / 2, window.innerHeight - size / 2)
  };

  if (search) {
    const edge = x < window.innerWidth / 2 ? size / 2 : window.innerWidth - size / 2;

    const dx = clamp(edge - x, -size * 1.5, size * 1.5);

    scene.act(actor, 0, 520, {
      dx,
      pose: Math.abs(dx) < 3 ? "idle" : "run"
    });
    scene.act(actor, 520, 580, {
      dx,
      pose: "stretch",
      effect: "shake"
    });
    scene.act(actor, 1100, 800, {
      ...target,
      pose: Math.hypot(target.dx - dx, target.dy) < 3 ? "idle" : "run"
    });
  } else {
    scene.act(actor, 0, 450, {
      pose: present ? "stretch" : "idle",
      effect: "nod"
    });
  }

  return {
    delay: search ? 1900 : 450,
    target,
    spot
  };
}
