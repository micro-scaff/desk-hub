import type {
  IPoint
} from "@/shared/utils/geometry";

import type IAvatarProps from "../contracts/IAvatarProps";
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
  offsets: number[];
  frames: Keyframe[];
  duration: number;
  period: number;
}

interface ISegment {
  index: number;
  fraction: number;
}

function measure(element: HTMLElement, path: TPath): IMetrics {
  const width = window.innerWidth - element.offsetWidth;

  const height = window.innerHeight - element.offsetHeight;

  let distance = 0;

  const lengths = path.points.map((point, index) => {
    const last = path.points[index - 1];

    if (last) {
      distance += Math.hypot((point.x - last.x) * width, (point.y - last.y) * height);
    }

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

  const cycles = distance / Math.max(1, element.offsetWidth * 0.6);

  // 小尺寸下用步幅修正过快的路线，保留部分原速度差。位移与落脚始终使用同一时钟。
  const paced = cycles * path.minimumPeriod + .2 * path.duration;

  const duration = Math.max(path.duration, cycles * 320, paced);

  return {
    width,
    height,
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
    fill: "forwards"
  });

  let shift = initialPhase;

  const phase = (): number => {
    return shift + Number(movement.currentTime ?? 0) * 2 * Math.PI / metrics.period;
  };

  function segment(): ISegment {
    const {
      offsets, duration
    } = metrics;

    const progress = Math.min(1, Math.max(0, Number(movement.currentTime ?? 0) / duration));

    let index = 1;

    while (index < offsets.length - 1 && offsets[index] < progress) {
      index++;
    }

    const length = offsets[index] - offsets[index - 1];

    return {
      index,
      fraction: length ? (progress - offsets[index - 1]) / length : 0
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

    const from = next.offsets[index - 1];

    const time = (from + (next.offsets[index] - from) * fraction) * next.duration;

    const effect = movement.effect as KeyframeEffect;

    shift = phase() - time * 2 * Math.PI / next.period;
    metrics = next;
    effect.setKeyframes(next.frames);
    effect.updateTiming({
      duration: next.duration
    });
    movement.currentTime = time;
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
      phase
    },
    current() {
      const {
        index, fraction
      } = segment();

      const from = path.points[index - 1];

      const to = path.points[index];

      return {
        x: from.x + fraction * (to.x - from.x),
        y: from.y + fraction * (to.y - from.y)
      };
    },
    cancel() {
      observer.disconnect();
      movement.onfinish = null;
      movement.cancel();
    }
  };
}
