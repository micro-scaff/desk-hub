/** 让桌宠沿规划路线移动，并为当前动画提供可暂停的步态时钟。 */
import type IPoint from "../../types/geometry/IPoint";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type planRoaming from "./planRoaming";
import roamTransform from "./roamTransform";

type TPath = NonNullable<ReturnType<typeof planRoaming>>;

interface IRoute {
  directed: boolean;
  movement: Animation;
  gait: NonNullable<IAvatarProps["gait"]>;
  current: () => IPoint;
  cancel: () => void;
}

interface IMetrics {
  width: number;
  height: number;
  horizontalUnits: number;
  arcLength: number;
  offsets: number[];
  frames: Keyframe[];
  duration: number;
  period: number;
}

interface ISegment {
  at: number;
  index: number;
  fraction: number;
  point: IPoint;
}

function measure(element: HTMLElement, path: TPath): IMetrics {
  const size = element.offsetWidth;

  const width = window.innerWidth - size;

  const height = window.innerHeight - element.offsetHeight;

  let distance = 0;

  const lengths = path.points.map((point, index) => {
    const last = path.points[index - 1] ?? point;

    distance += Math.hypot((point.x - last.x) * width, (point.y - last.y) * height);

    return distance;
  });

  const offsets = lengths.map((value, index) => {
    return distance ? value / distance : index / (lengths.length - 1);
  });

  const frames = path.points.map((point, index) => {
    return {
      transform: roamTransform(point),
      offset: path.points.length > 2 ? offsets[index] : null
    };
  });

  const cycles = distance / Math.max(1, size * 0.6);

  // 小尺寸下用步幅修正过快的路线，保留部分原速度差。位移与落脚始终使用同一时钟。
  const duration = Math.max(path.duration, cycles * 320, cycles * path.minimumPeriod + .2 * path.duration);

  return {
    width,
    height,
    horizontalUnits: 256 * width / Math.max(1, size),
    arcLength: 256 * distance / Math.max(1, size),
    offsets,
    frames,
    duration,
    period: cycles > 0 ? duration / cycles : duration
  };
}

/**
 * 按实际路程分配关键帧时间。尺寸改变时保持当前路段、落脚相位和暂停状态。
 * @param element 负责移动的宠物容器。
 * @param path 规划的路线和预计耗时。
 * @param directed 右键指定的路线到达前忽略指针悬停。
 * @param initialPhase 改道时承接上一段路线的步态相位，单位为弧度。
 * @param initialPeriod 连续改道时沿用起步时的周期，避免跨步中途切换腿序。
 * @returns 合成器位移动画及渲染器共用的步态时钟。
 */
export default function animateRoute(element: HTMLElement, path: TPath, directed = false, initialPhase = 0, initialPeriod?: number): IRoute {
  let metrics = measure(element, path);

  const movement = element.animate(metrics.frames, {
    duration: metrics.duration,
    easing: "linear",
    fill: "both"
  });

  // 初次起身先在原地换支撑脚，改道则直接续步。负时间段由首帧保持起点。
  if (path.preparation && initialPeriod === undefined) {
    movement.currentTime = -path.preparation;
  }

  let shift = initialPhase;

  const phase = (): number => {
    return shift + Math.max(0, Number(movement.currentTime ?? 0)) * 2 * Math.PI / metrics.period;
  };

  function segment(at = Math.min(1, Math.max(0, Number(movement.currentTime ?? 0) / metrics.duration))): ISegment {
    let index = 1;

    while (index < metrics.offsets.length - 1 && metrics.offsets[index] < at) {
      index++;
    }

    const length = metrics.offsets[index] - metrics.offsets[index - 1];

    const fraction = length ? (at - metrics.offsets[index - 1]) / length : 0;

    const from = path.points[index - 1];

    const to = path.points[index];

    return {
      at,
      index,
      fraction,
      point: {
        x: from.x + fraction * (to.x - from.x),
        y: from.y + fraction * (to.y - from.y)
      }
    };
  }

  // 重新按弧长分配关键帧。宽高比改变时不能直接沿用旧的时间百分比。
  function resize(): void {
    const next = measure(element, path);

    if (metrics.width === next.width && metrics.height === next.height && metrics.period === next.period && metrics.duration === next.duration) {
      return;
    }

    const {
      index, fraction
    } = segment();

    const time = ((1 - fraction) * next.offsets[index - 1] + fraction * next.offsets[index]) * next.duration;

    const effect = movement.effect as KeyframeEffect;

    shift = phase() - time * 2 * Math.PI / next.period;
    metrics = next;
    effect.setKeyframes(next.frames);
    effect.updateTiming({
      duration: next.duration
    });

    if (Number(movement.currentTime) >= 0) {
      movement.currentTime = time;
    }
  }

  const observer = new window.ResizeObserver(resize);

  observer.observe(element);

  if (element.parentElement) {
    observer.observe(element.parentElement);
  }

  return {
    directed,
    movement,
    gait: {
      initialPeriod: initialPeriod ?? metrics.period,
      get period() {
        return metrics.period;
      },
      phase,
      project(step) {
        const here = segment();

        // 以同一落地点跨过弯道，首尾按相邻线段外推，不在起停时截断步幅。
        const dx = metrics.arcLength ? segment(here.at + step / metrics.arcLength).point.x - here.point.x : 0;

        return dx * metrics.horizontalUnits * (path.facing === "left" ? -1 : 1);
      }
    },
    current() {
      return segment().point;
    },
    cancel() {
      observer.disconnect();
      movement.onfinish = null;
      movement.cancel();
    }
  };
}
