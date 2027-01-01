/** 合成器负责独立位移，角色内部骨架继续驱动步伐和神态。 */
import {
  clamp
} from "@/shared/utils/geometry";

import type ICue from "./ICue";
import type IActor from "./IActor";
import type IPlayer from "./IPlayer";
import effects from "./effects";
import sceneGait from "./sceneGait";

interface IPerformance {
  play: (cue: ICue, duration: number) => void;
  stop: () => void;
}

/**
 * 只覆盖当前的临时走位和姿态，保留漫游路线与原先的朝向。
 * @param player 角色实例。
 * @param actor 本场起点。
 * @param reduced 是否禁用额外移动。
 * @returns 开始一段动作和结束整段演出的方法。
 */
export default function perform(player: IPlayer, actor: IActor, reduced: boolean): IPerformance {
  const {
    element, controller, show
  } = player;

  let movement: Animation | undefined;

  let accent: Animation | undefined;

  let gait: ICue["gait"];

  controller.hold(true);

  return {

    /**
     * 从上一段的实际位置接续，避免提前打断时跳帧。
     * @param cue 下一段动作。
     * @param duration 持续毫秒数。
     * @returns {void} 无返回值。
     */
    play(cue: ICue, duration: number) {
      const {
        dx = 0, dy = 0, tilt = 0, effect
      } = cue;

      const {
        x, y, size, movable
      } = actor;

      const left = movable ? clamp(dx, size / 2 - x, window.innerWidth - size / 2 - x) : 0;

      const top = movable ? clamp(dy, size / 2 - y, window.innerHeight - size / 2 - y) : 0;

      const rect = element.getBoundingClientRect();

      const startX = (cue.from?.x ?? rect.left + size / 2) - x;

      const startY = (cue.from?.y ?? rect.top + size / 2) - y;

      const phase = gait?.phase() ?? 0;

      gait = undefined;
      movement?.cancel();
      accent?.cancel();

      if (movable) {
        movement = element.animate([
          {
            translate: `${startX}px ${startY}px`
          },
          {
            translate: `${left}px ${top}px`
          }
        ], {
          duration,
          fill: "forwards",
          easing: "linear"
        });
      }

      if (movement && cue.pose === "run") {
        gait = sceneGait(movement, {
          x: left - startX,
          y: top - startY
        }, size, duration, phase);
      }

      const body = element.firstElementChild;

      // 捉迷藏时仅露出半个身子，隐藏的部分不拦截桌面点击。
      const edge = movable ? cue.edge : undefined;

      element.style.clipPath = edge ? (edge === "left" ? "inset(0 41% 0 0)" : "inset(0 0 0 41%)") : "";
      const shift = edge === "left" ? -43 : 43;

      if (!reduced && body && (effect || tilt)) {
        const frames = effect ? effects[effect] : [
          "none",
          "none"
        ];

        accent = body.animate(frames.map((transform, index) => {
          const offset = edge ? shift * (index === 0 ? .35 : (index === 2 ? 1.12 : 1)) : 0;

          return {
            transform: `translateX(${offset}%) rotate(${tilt}deg) ${transform === "none" ? "" : transform}`
          };
        }), {
          duration,
          fill: "forwards",
          easing: "ease-in-out"
        });
      }

      element.style.zIndex = cue.front ? "3" : "2";
      show({
        ...cue,
        gait,
        pose: !movable && cue.pose === "run" ? "idle" : cue.pose,
        facing: cue.facing ?? (Math.abs(left - startX) > 2 ? (left > startX ? "right" : "left") : undefined)
      });
    },

    /**
     * 移除临时变换并交还漫游时钟。
     * @returns {void} 无返回值。
     */
    stop() {
      movement?.cancel();
      accent?.cancel();
      element.style.removeProperty("z-index");
      element.style.removeProperty("clip-path");
      show();
      controller.hold(false);
    }
  };
}
