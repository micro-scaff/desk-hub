import type {
  IPoint
} from "@/shared/utils/geometry";

import type {
  TPetKind
} from "../types";
import type IAvatarProps from "../avatars/contracts/IAvatarProps";
import careDuration from "../domain/careDuration";
import planQuiet from "./planQuiet";
import planRun from "./planRun";
import roamTransform from "./roamTransform";

type TMotion = Pick<IAvatarProps, "pose" | "facing" | "paused">;

interface IController {
  react: (pose: IAvatarProps["pose"], duration?: number) => void;
  hover: (inside: boolean) => void;
  drag: (position: IPoint) => void;
  drop: () => void;
  stop: () => void;
}

/**
 * 拖动重新设置漫游起点，悬停和照顾独立控制何时可以出发。
 * @param element 负责位移的容器。
 * @param kind 宠物身份。
 * @param update 切换角色姿势与朝向。
 * @param mode 漫游方式，减少动态时只允许手动移动。
 * @returns 本次漫游的交互与释放接口。
 */
export default function startRoaming(
    element: HTMLElement, kind: TPetKind, update: (motion: TMotion) => void,
    mode: "quiet" | "active" | "fixed" = "quiet"
): IController {
  let position = {
    x: kind === "cat" ? 0 : 1,
    y: 1
  };

  let facing: "left" | "right" = kind === "cat" ? "right" : "left";

  let movement: Animation | undefined;

  let departure: number | undefined;

  let feedback: number | undefined;

  let inside = false;

  let dragging = false;

  let anchor = position.x;

  let reaction: IAvatarProps["pose"] | undefined;

  function wait(first = false): void {

    // 两只宠物首次出发时间错开，后续各自随机停留。
    const base = first && kind === "dog" ? 46_000 : 30_000;

    const quiet = base + Math.random() * (first ? 14_000 : 30_000);

    departure = window.setTimeout(() => {
      departure = undefined;
      sync();
    }, mode === "quiet" ? quiet : 1400 + Math.random() * 2400);
  }

  function clearRoute(): void {
    window.clearTimeout(departure);
    departure = undefined;

    if (movement) {
      movement.onfinish = null;
      movement.cancel();
      movement = undefined;
    }
  }

  function run(): void {
    const width = window.innerWidth - element.offsetWidth;

    const height = window.innerHeight - element.offsetHeight;

    const path = mode === "quiet"
      ? planQuiet(kind, position, width, element.offsetWidth, anchor)
      : planRun(kind, position, width, height);

    if (mode === "quiet" && path.end.x === position.x) {
      wait();

      return;
    }

    position = path.end;
    ({
      facing
    } = path);
    movement = element.animate(path.points.map(point => {
      return {
        transform: roamTransform(point)
      };
    }), {
      duration: path.duration,
      easing: "cubic-bezier(0.27, 0.1, 0.73, 0.9)",
      fill: "forwards"
    });

    movement.onfinish = () => {
      element.style.transform = roamTransform(position);
      clearRoute();
      wait();
      sync();
    };
  }

  function sync(): void {
    const blocked = dragging || inside || Boolean(reaction) || mode === "fixed";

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
      pose: reaction ?? (movement && !blocked ? "run" : "idle"),
      paused: (dragging || inside) && !reaction
    });
  }

  element.style.transform = roamTransform(position);

  if (mode === "quiet") {
    wait(true);
  }

  sync();

  return {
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
      dragging = false;
      clearRoute();
      window.clearTimeout(feedback);
    }
  };
}
