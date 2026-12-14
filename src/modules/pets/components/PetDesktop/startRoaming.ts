/** 将位移交给合成器，只有停下、起跑、互动时才触发角色姿势更新。 */
import type {
  IPoint
} from "@/shared/utils/geometry";

import type {
  TCareAction,
  TPetKind
} from "../../types";
import planRun from "./planRun";

interface IMotion {
  facing: "left" | "right";
  pose: "run" | "idle" | TCareAction;
}

interface IController {
  react: (pose: TCareAction) => void;
  stop: () => void;
}

/**
 * 计算相对位移，窗口尺寸或成长阶段变化时由浏览器按新尺寸重新定位。
 * @param point 横纵坐标均在 0 到 1 之间的位置。
 * @returns 对应的位移动画关键帧。
 */
function frame(point: IPoint): Keyframe {
  const x = point.x * 100;

  const y = point.y * 100;

  return {
    transform: `translate(calc(${x}vw - ${x}%), calc(${y}vh - ${y}%))`
  };
}

/**
 * 在往返跑动间穿插休息，收到互动时短暂停在原地，随后继续原路线。
 * @param element 只负责定位的宠物容器，角色内部可独立播放动画。
 * @param kind 宠物种类，用于确定出生位置和运动路线。
 * @param update 更新朝向和姿势。
 * @returns 响应养成操作和销毁动画的控制方法。
 */
export default function startRoaming(element: HTMLElement, kind: TPetKind, update: (motion: IMotion) => void): IController {
  const initial = {
    x: kind === "cat" ? 0.08 : 0.92,
    y: 0.82
  };

  let path: ReturnType<typeof planRun>;

  let movement: Animation;

  let timer: number;

  /**
   * 继续播放被打断的跑动，或从上次停留位置开始下一段。
   * @returns {void} 无返回值。
   */
  function run(): void {
    if (movement?.playState === "paused") {
      movement.play();
    } else {
      movement?.cancel();
      const width = window.innerWidth - element.offsetWidth;

      const height = window.innerHeight - element.offsetHeight;

      path = planRun(kind, path?.end ?? initial, width, height);
      const frames = path.points.map(point => {
        return frame(point);
      });

      movement = element.animate(frames, {
        duration: path.duration,
        easing: "cubic-bezier(0.27, 0.1, 0.73, 0.9)",
        fill: "forwards"
      });
    }

    update({
      facing: path.facing,
      pose: "run"
    });
    movement.onfinish = pause;
  }

  /**
   * 每段结束后等待一会儿，两只宠物各自决定下一次出发时间。
   * @returns {void} 无返回值。
   */
  function pause(): void {
    update({
      facing: path.facing,
      pose: "idle"
    });
    timer = window.setTimeout(run, 1400 + Math.random() * 2400);
  }

  /**
   * 连续互动只保留最近一次动作的恢复计时。
   * @param pose 由养成页发起的喂食、玩耍或休息动作。
   * @returns {void} 无返回值。
   */
  function react(pose: TCareAction): void {
    window.clearTimeout(timer);
    movement.onfinish = null;

    if (movement.playState === "running") {
      movement.pause();
    }

    update({
      facing: path.facing,
      pose
    });
    timer = window.setTimeout(run, 2000);
  }

  /**
   * 宠物回家或窗口卸载后销毁位移与待执行的回调。
   * @returns {void} 无返回值。
   */
  function stop(): void {
    window.clearTimeout(timer);
    movement.onfinish = null;
    movement.cancel();
  }

  run();

  return {
    react,
    stop
  };
}
