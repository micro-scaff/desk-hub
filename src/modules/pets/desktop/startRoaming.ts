import type {
  IPoint
} from "@/shared/utils/geometry";

import type {
  TCareAction,
  TPetKind
} from "../types";
import type IAvatarProps from "../avatars/contracts/IAvatarProps";
import planQuiet from "./planQuiet";
import planRun from "./planRun";

type TMotion = Pick<IAvatarProps, "pose" | "facing" | "paused">;

interface IController {
  react: (pose: TCareAction) => void;
  hover: (inside: boolean) => void;
  stop: () => void;
}

/**
 * 以可移动区域的比例定位，工作区或成长尺寸变化时仍保持在屏内。
 * @param point 归一化的落脚位置。
 * @param point.x 水平方向比例。
 * @param point.y 垂直方向比例。
 * @returns 合成器使用的位移。
 */
function transform({
  x, y
}: IPoint): string {
  return `translate(calc(${x * 100}vw - ${x * 100}%), calc(${y * 100}vh - ${y * 100}%))`;
}

/**
 * 分离出发与互动计时，悬停、照顾重叠时等待两者都结束再恢复原路线。
 * @param element 负责位移的容器。
 * @param kind 宠物身份。
 * @param update 切换角色姿势与朝向。
 * @param mode 漫游方式，减少动态时固定在角落。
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

  let reaction: TCareAction | undefined;

  /**
   * 两只宠物首段等待时间错开，后续各自随机停留。
   * @param first 是否首次出发。
   * @returns {void} 无返回值。
   */
  function wait(first = false): void {
    const base = first && kind === "dog" ? 46_000 : 30_000;

    const quiet = base + Math.random() * (first ? 14_000 : 30_000);

    departure = window.setTimeout(() => {
      departure = undefined;
      sync();
    }, mode === "quiet" ? quiet : 1400 + Math.random() * 2400);
  }

  /**
   * 已到终点时将位移交还给容器，避免保留已完成的动画。
   * @returns {void} 无返回值。
   */
  function finish(): void {
    element.style.transform = transform(position);
    movement?.cancel();
    movement = undefined;
    wait();
    sync();
  }

  /**
   * 当前没有等待或暂停条件时才创建下一段路线。
   * @returns {void} 无返回值。
   */
  function run(): void {
    const width = window.innerWidth - element.offsetWidth;

    const height = window.innerHeight - element.offsetHeight;

    const path = mode === "quiet"
      ? planQuiet(kind, position, width, element.offsetWidth)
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
        transform: transform(point)
      };
    }), {
      duration: path.duration,
      easing: "cubic-bezier(0.27, 0.1, 0.73, 0.9)",
      fill: "forwards"
    });
    movement.onfinish = finish;
  }

  /**
   * 按交互优先级同步位移与角色动作。
   * @returns {void} 无返回值。
   */
  function sync(): void {
    const blocked = inside || Boolean(reaction) || mode === "fixed";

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
      paused: mode === "fixed" || (inside && !reaction)
    });
  }

  element.style.transform = transform(position);

  if (mode === "quiet") {
    wait(true);
  }

  sync();

  return {
    hover: next => {
      if (inside === next) {
        return;
      }

      inside = next;
      sync();
    },
    react: pose => {
      window.clearTimeout(feedback);
      reaction = pose;
      sync();
      feedback = window.setTimeout(() => {
        reaction = undefined;
        sync();
      }, 2000);
    },
    stop: () => {
      window.clearTimeout(departure);
      window.clearTimeout(feedback);

      if (movement) {
        movement.onfinish = null;
        movement.cancel();
      }
    }
  };
}
