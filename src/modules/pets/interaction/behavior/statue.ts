/**
 * 木头人的单次对局，只有指针真正远离后才允许下一次抓包。
 */
import {
  clamp
} from "@/shared/utils/geometry";
import type {
  IPoint
} from "@/shared/utils/geometry";

import type IActor from "../stage/IActor";
import type Scene from "../stage/Scene";
import nearby from "./nearby";

/**
 * 轻步靠近、装睡和睁眼沿用当前走位，第二次被发现时结束游戏。
 * @param scene 本次演出。
 * @param actor 发起者。
 * @param start 初始指针位置。
 * @param finish 抓包两次后在当前位置完成表演。
 * @returns 持续接收本地指针更新的回调。
 */
export default function statue(scene: Scene, actor: IActor, start: IPoint, finish: (dx: number, dy: number) => void): (cursor: IPoint) => void {
  const {
    x, y, size, movable
  } = actor;

  let dx = 0;

  let dy = 0;

  let round = 0;

  let next = 0;

  let last = start;

  let frozenAt: number | undefined;

  const duration = 610;

  let movingUntil = 0;

  let fromX = 0;

  let fromY = 0;

  return cursor => {
    const now = performance.now();

    // 舞台以线性速度走完这一小步，半路被发现时就在实际位置停下。
    const remaining = clamp((movingUntil - now) / duration, 0, 1);

    const here = {
      x: x + dx + (fromX - dx) * remaining,
      y: y + dy + (fromY - dy) * remaining
    };

    const distance = Math.hypot(cursor.x - here.x, cursor.y - here.y);

    const approach = Math.hypot(last.x - here.x, last.y - here.y) - distance;

    last = cursor;

    if (now < next && (remaining === 0 || approach <= 5)) {
      return;
    }

    if (frozenAt !== undefined) {
      if (distance > Math.max(1.2 * size, frozenAt + 6)) {
        frozenAt = undefined;
        scene.act(actor, 0, 540, {
          dx,
          dy,
          gesture: "wink",
          effect: "peek"
        });
        next = now + 550;
      }

      return;
    }

    if (approach > 5) {
      dx = here.x - x;
      dy = here.y - y;
      movingUntil = 0;
      round++;

      if (round >= 2) {
        finish(dx, dy);

        return;
      }

      frozenAt = distance;
      scene.act(actor, 0, 900, {
        dx,
        dy,
        pose: "rest"
      });
      next = now + 780;

      return;
    }

    if (distance > size) {
      const step = nearby({
        ...actor,
        ...here
      }, cursor, .9);

      const scale = Math.min(1, size * .35 / Math.max(1, Math.hypot(step.dx, step.dy)));

      fromX = dx;
      fromY = dy;
      dx = clamp(dx + step.dx * scale, size / 2 - x, window.innerWidth - size / 2 - x);
      dy = clamp(dy + step.dy * scale, size / 2 - y, window.innerHeight - size / 2 - y);
      scene.act(actor, 0, duration, {
        dx,
        dy,
        pose: movable ? "run" : "idle",
        facing: step.facing
      });
      movingUntil = now + duration;
      next = movingUntil;
    }
  };
}
