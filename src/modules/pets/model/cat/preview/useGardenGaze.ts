/** 在庭院内采样指针，向动画提供与桌面交互一致的视线坐标。 */
import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  RefObject
} from "react";

import {
  clamp
} from "@/shared/utils/geometry";

import type IAvatarProps from "../../../contracts/IAvatarProps";

interface IGaze {
  gardenRef: RefObject<HTMLDivElement | null>;
  petRef: RefObject<HTMLButtonElement | null>;
  gaze: IAvatarProps["gaze"];
}

/** 与绘制时钟共享可变采样，光标移动不需要触发庭院重绘。 */
class Gaze {
  x = 0;

  y = 0;

  weight = 0;

  /**
   * 以角色尺寸为单位计算方向，逐渐衰减远处的吸引力。
   * @param event 庭院内的指针位置。
   * @param rect 当前模型的可见范围。
   * @returns {void} 无返回值。
   */
  follow(event: PointerEvent, rect: DOMRect): void {
    if (!rect.width || !rect.height) {
      return;
    }

    const x = (event.clientX - rect.left) / rect.width - .5;

    const y = (event.clientY - rect.top) / rect.height - .5;

    const radius = Math.hypot(x, y);

    this.x = x / Math.max(.6, radius);
    this.y = y / Math.max(.6, radius);
    this.weight = clamp(2.8 - radius, 0, 1);
  }

  /**
   * 离开庭院或窗口失焦后交还给模型的自然待机。
   * @returns {void} 无返回值。
   */
  release(): void {
    this.weight = 0;
  }
}

/**
 * 仅在查看模型时监听指针，原画和隐藏的庭院无需采样。
 * @param active 是否正在显示支持追踪的模型。
 * @returns 庭院、角色容器的引用及当前视线。
 */
export default function useGardenGaze(active: boolean): IGaze {
  const gardenRef = useRef<HTMLDivElement>(null);

  const petRef = useRef<HTMLButtonElement>(null);

  const [
    gaze
  ] = useState(() => {
    return new Gaze();
  });

  useEffect(() => {
    const garden = gardenRef.current;

    const pet = petRef.current;

    if (!active || !garden || !pet) {
      return;
    }

    /**
     * 获取当前尺寸，兼容切换阶段与桌面像素预览。
     * @param event 当前指针位置。
     * @returns {void} 无返回值。
     */
    const follow = (event: PointerEvent): void => {
      gaze.follow(event, pet.getBoundingClientRect());
    };

    const release = gaze.release.bind(gaze);

    garden.addEventListener("pointermove", follow);
    garden.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);

    return () => {
      garden.removeEventListener("pointermove", follow);
      garden.removeEventListener("pointerleave", release);
      window.removeEventListener("blur", release);
      release();
    };
  }, [
    active,
    gaze
  ]);

  return {
    gardenRef,
    petRef,
    gaze: active ? gaze : undefined
  };
}
