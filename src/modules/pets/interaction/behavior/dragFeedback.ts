/** 仅在本体主键拖动时收集当次曲线，取消或松开后释放。 */
import type {
  IPoint
} from "@/shared/utils/geometry";

import type IPlayer from "../stage/IPlayer";
import snapshot from "../stage/snapshot";
import type World from "../stage/World";
import answer from "./answer";
import land from "./land";

interface IDragFeedback {
  move: (point: IPoint, start: boolean) => void;
  end: (moved: boolean, released: boolean) => void;
}

/**
 * 区分单击、连续点击、拖起、落地和曲线复刻。
 * @param world 桌面演出管理器。
 * @param player 被抓取的角色。
 * @returns 接到原有捕获流程的回调。
 */
export default function dragFeedback(world: World, player: IPlayer): IDragFeedback {
  let path: IPoint[] = [];

  let speed = 0;

  let last = 0;

  let clicks = 0;

  let tapped = 0;

  const {
    kind, element
  } = player;

  /**
   * 抓取中只更新当前角色，拖动不打断照顾。
   * @param point 指针工作区坐标。
   * @param start 是否刚超过拖动阈值。
   * @returns {void} 无返回值。
   */
  function move(point: IPoint, start: boolean): void {
    if (start) {
      world.scene?.stop();
      clicks = 0;
      speed = 0;
    }

    if (!player.pet.interaction || player.busyUntil > Date.now() || player.notice || world.passive) {
      return;
    }

    if (start) {
      player.show({
        gesture: "carry",
        pose: "idle"
      });
    }

    const previous = path[path.length - 1] ?? point;

    const now = performance.now();

    const delta = point.x - previous.x;

    const distance = Math.hypot(delta, point.y - previous.y);

    if (distance > 2 || start) {
      speed = distance / Math.max(8, now - last);
      last = now;

      if (path.length >= 192) {
        path = path.filter((_p, i) => {
          return i % 2 === 0;
        });
      }

      path.push(point);

      if (!world.preference.matches) {
        element.style.setProperty("--carry-tilt", `${Math.max(-16, Math.min(16, -delta * 1.6))}deg`);
      }
    }
  }

  /**
   * 复位捕获态，真实松手才触发点击、记忆和落地动作。
   * @param moved 是否实际移动。
   * @param released 是否正常松开。
   * @returns {void} 无返回值。
   */
  function end(moved: boolean, released: boolean): void {
    const samples = path;

    path = [];

    if (moved) {
      element.style.removeProperty("--carry-tilt");
      player.show();
    }

    if (!released || world.blocked || !player.pet.interaction || player.notice) {
      return;
    }

    if (!moved && world.scene?.tap?.(kind)) {
      return;
    }

    if (!world.free(player) || world.scene?.exclusive) {
      return;
    }

    if (!moved) {
      clicks = Date.now() - tapped < 520 ? clicks + 1 : 1;
      tapped = Date.now();

      if (clicks === 3) {
        clicks = 0;
      }

      world.scene?.stop();
      const current = snapshot(player, world.preference.matches);

      answer(world, current, world.point ?? current, clicks === 0 ? "angry" : "rub");

      return;
    }

    const velocity = performance.now() - last > 120 ? 0 : speed;

    land(world, snapshot(player, world.preference.matches), samples, velocity);
  }

  return {
    move,
    end
  };
}
