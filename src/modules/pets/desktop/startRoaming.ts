import type {
  IPoint
} from "@/shared/utils/geometry";

import type {
  TPetKind
} from "../types";
import type IAvatarProps from "../contracts/IAvatarProps";
import careDuration from "../domain/careDuration";
import petRules from "../domain/petRules";
import animateRoute from "./animateRoute";
import initialPosition from "./initialPosition";
import type IRoamingController from "./IRoamingController";
import planDestination from "./planDestination";
import planQuiet from "./planQuiet";
import planRun from "./planRun";
import roamDelay from "./roamDelay";
import roamTransform from "./roamTransform";

/**
 * 拖动重新设置漫游起点，悬停和照顾独立控制何时可以出发。
 * @param element 负责位移的容器。
 * @param kind 宠物身份。
 * @param update 切换角色姿势与朝向。
 * @param mode 漫游方式，减少动态时只允许手动移动。
 * @returns 本次漫游的交互与释放接口。
 */
export default function startRoaming(
    element: HTMLElement, kind: TPetKind,
    update: (motion: Pick<IAvatarProps, "pose" | "facing" | "paused" | "gait">) => void,
    mode: "quiet" | "active" | "fixed" = "quiet"
): IRoamingController {
  let position = initialPosition(kind, window.innerWidth, window.innerHeight);

  let facing: "left" | "right" = position.x < 0.5 ? "right" : "left";

  let route: ReturnType<typeof animateRoute> | undefined;

  let departure: number | undefined;

  let feedback: number | undefined;

  let inside: boolean | "hold" = false;

  let dragging = false;

  let anchor = position.x;

  let reaction: IAvatarProps["pose"] | undefined;

  function wait(first = false): void {
    departure = window.setTimeout(() => {
      departure = undefined;
      sync();
    }, roamDelay(kind, mode, first));
  }

  function clearRoute(): void {
    window.clearTimeout(departure);
    departure = undefined;

    if (route) {
      route.movement.onfinish = null;
      route.movement.cancel();
      route = undefined;
    }
  }

  function run(target?: IPoint): void {
    const width = window.innerWidth - element.offsetWidth;

    const height = window.innerHeight - element.offsetHeight;

    const path = target ? planDestination(element, target, width, height) : automatic(width, height);

    if (target) {
      clearRoute();
    }

    if (mode === "quiet" && path.end.x === position.x) {
      wait();

      return;
    }

    ({
      end: position, facing
    } = path);
    path.duration /= petRules.roamingSpeed[kind];
    route = animateRoute(element, path, width, height, Boolean(target));

    route.movement.onfinish = () => {
      element.style.transform = roamTransform(position);
      clearRoute();
      wait();
      sync();
    };
  }

  function automatic(width: number, height: number): ReturnType<typeof planRun> {
    return mode === "quiet"
      ? planQuiet(kind, position, width, element.offsetWidth, anchor)
      : planRun(kind, position, width, height);
  }

  function sync(): void {
    const blocked = dragging || inside === "hold" || (inside && !route?.directed) || Boolean(reaction) || mode === "fixed";

    const movement = route?.movement;

    if (blocked) {
      if (movement?.playState === "running") {
        movement.pause();
      }
    } else if (movement?.playState === "paused") {
      movement.play();
    } else if (!movement && departure === undefined) {
      run();
    }

    update({
      facing,
      gait: route?.gait,
      pose: reaction ?? (route && !blocked ? "run" : "idle"),
      paused: blocked && !reaction && Boolean(dragging || inside)
    });
  }

  element.style.transform = roamTransform(position);

  if (mode === "quiet") {
    wait(true);
  }

  sync();

  return {
    moveTo: target => {
      if (mode !== "active" || dragging || reaction || inside === "hold") {
        return;
      }

      run(target);
      sync();
    },
    drag: next => {
      position = next;
      element.style.transform = roamTransform(position);

      if (!dragging) {
        dragging = true;
        clearRoute();
        sync();
      }
    },
    drop: () => {
      if (!dragging) {
        return;
      }

      dragging = false;
      anchor = position.x;

      if (mode !== "fixed") {
        wait();
      }

      sync();
    },
    hover: next => {
      if (inside === next) {
        return;
      }

      inside = next;
      sync();
    },
    react: (pose, duration = careDuration(pose)) => {
      if (pose === "pet" && reaction && reaction !== "pet") {
        return;
      }

      window.clearTimeout(feedback);
      reaction = pose;
      sync();
      feedback = window.setTimeout(() => {
        reaction = undefined;
        sync();
      }, duration);
    },
    stop: () => {
      clearRoute();
      window.clearTimeout(feedback);
    }
  };
}
