/** 在同一层播放图标和透明道具的完整轨迹，不接管光标。 */
import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  JSX
} from "react";

import type IPoint from "../../types/geometry/IPoint";
import heart from "../assets/winged-heart.webp";
import type IStage from "./IStage";

interface IProps {
  icon: Parameters<IStage["prop"]>[0];
  from: IPoint;
  to: IPoint;
  via?: IPoint[];
  color: string;
  size: number;
  duration: number;
  reduced: boolean;
}

/**
 * 通过合成器一次性播放道具，不按帧刷新桌面组件树。
 * @param props 起止位置、等时途经点、绘制样式和时长。
 * @returns 透明的道具层。
 */
export default function MovingProp(props: IProps): JSX.Element {
  const ref = useRef<HTMLSpanElement>(null);

  const {
    icon: Icon, from, to, via, size, color, duration, reduced
  } = props;

  useLayoutEffect(() => {
    if (reduced) {
      return;
    }

    const path = [
      from,
      ...via ?? [],
      to
    ];

    const frames = path.map((point, i) => {
      const dx = point.x - from.x;

      const dy = point.y - from.y;

      const transform = `translate(${dx}px,${dy}px)`;

      if (Icon !== "winged-heart") {
        return {
          transform
        };
      }

      // 接力期间只移动同一个节点。爱心随飞行方向微倾，在两端轻轻浮现和淡出。
      const tilt = Math.sign(point.x - (path[i - 1] ?? point).x) * 9;

      const end = i === 0 || i === path.length - 1;

      return {
        transform: `${transform} rotate(${tilt}deg) scale(${end ? .65 : 1})`,
        opacity: end ? 0 : 1
      };
    });

    const move = ref.current?.animate(frames, {
      duration,
      fill: "forwards"
    });

    return () => {
      move?.cancel();
    };
  }, [
    Icon,
    from,
    to,
    via,
    duration,
    reduced
  ]);

  return (
    <span
      ref={ref}
      aria-hidden
      style={{
        position: "fixed",
        display: "grid",
        placeItems: "center",
        width: size,
        height: size,
        pointerEvents: "none",
        zIndex: 4,
        left: from.x - size / 2,
        top: from.y - size / 2,
        filter: "drop-shadow(0 1px 2px #2f294633)"
      }}>
      {Icon === "winged-heart" ? (
        <img
          src={heart}
          alt=""
          width={size}
          draggable={false} />
      ) : (
        <Icon
          size={size}
          color={color}
          fill="white" />
      )}
    </span>
  );
}
