/** 仅在活泼漫游且用户启用右键移动时接管目的地。 */
import {
  useLayoutEffect
} from "react";
import type {
  RefObject
} from "react";

import bridge from "../../ipc/bridge";
import type World from "../../interaction/stage/World";
import type IRoamingController from "../types/IRoamingController";

/**
 * 右键移动优先于互动，保留拖拽和截图操作。
 * @param world 当前工作区。
 * @param controllerRef 漫游控制器。
 * @param enabled 当前能否接收右键定位。
 * @returns {void} 无返回值。
 */
export default function useDestination(world: World, controllerRef: RefObject<IRoamingController | undefined>, enabled: boolean): void {
  useLayoutEffect(() => {
    if (!enabled) {
      return;
    }

    return bridge.pets.onDestination((x, y) => {
      if (document.hidden || world.passive || document.querySelector("[data-pet-grab]")) {
        return;
      }

      world.scene?.stop();
      controllerRef.current?.moveTo({
        x,
        y
      });
    });
  }, [
    controllerRef,
    enabled,
    world
  ]);
}
