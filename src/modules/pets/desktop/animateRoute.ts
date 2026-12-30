import type IAvatarProps from "../contracts/IAvatarProps";
import type planRun from "./planRun";
import roamTransform from "./roamTransform";

interface IRoute {
  directed: boolean;
  movement: Animation;
  gait: NonNullable<IAvatarProps["gait"]>;
}

/**
 * 按实际路程分配关键帧时间。路线时钟每前进 0.6 个画布宽走完一轮，
 * 形象按自身步幅换算足部相位，暂停、丢帧后也能对准落脚点。
 * @param element 负责移动的宠物容器。
 * @param path 规划的路线和预计耗时。
 * @param width 可移动宽度。
 * @param height 可移动高度。
 * @param directed 右键指定的路线到达前忽略指针悬停。
 * @returns 合成器位移动画及渲染器共用的步态时钟。
 */
export default function animateRoute(element: HTMLElement, path: ReturnType<typeof planRun>, width: number, height: number, directed = false): IRoute {
  let distance = 0;

  const offsets = path.points.map((point, index) => {
    const last = path.points[index - 1];

    if (last) {
      distance += Math.hypot((point.x - last.x) * width, (point.y - last.y) * height);
    }

    return distance;
  });

  const cycles = distance / Math.max(1, element.offsetWidth * 0.6);

  // 在超宽屏上限制最高步频，避免短时间内跨过太多支撑相。
  const duration = Math.max(path.duration, cycles * 320);

  const period = cycles > 0 ? duration / cycles : duration;

  const movement = element.animate(path.points.map((point, index) => {
    return {
      transform: roamTransform(point),
      offset: distance && path.points.length > 2 ? offsets[index] / distance : null
    };
  }), {
    duration,
    easing: "linear",
    fill: "forwards"
  });

  return {
    directed,
    movement,
    gait: {
      period,
      phase: () => {
        return Number(movement.currentTime ?? 0) * 2 * Math.PI / period;
      }
    }
  };
}
