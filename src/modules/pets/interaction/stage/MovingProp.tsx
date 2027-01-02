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
import styles from "./props.module.css";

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

      if (typeof Icon !== "string") {
        return {
          transform
        };
      }

      // 道具在飞行中顺势倾斜，停在头顶或掌心时回正。
      const turn = Icon === "blue-butterfly" ? 22 : 9;

      const tilt = Math.sign(point.x - (path[i - 1] ?? point).x) * turn;

      const end = i === 0 || i === path.length - 1;

      const scale = end && Icon === "winged-heart" ? .65 : 1;

      return {
        transform: `${transform} rotate(${tilt}deg) scale(${scale})`,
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
      className={styles.prop}
      style={{
        width: size,
        height: size,
        left: from.x - size / 2,
        top: from.y - size / 2
      }}>
      {Icon === "winged-heart" ? (
        <img
          src={heart}
          alt=""
          width={size}
          draggable={false} />
      ) : (typeof Icon === "string" ? (
        <span
          className={styles.sprite}
          data-prop={Icon}
          data-reduced={reduced} />
      ) : (
        <Icon
          size={size}
          color={color}
          fill="white" />
      ))}
    </span>
  );
}
