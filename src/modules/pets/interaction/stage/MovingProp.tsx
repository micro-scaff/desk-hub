/** 装饰道具只绘制，不接管光标。 */
import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  JSX
} from "react";

import type {
  LucideIcon
} from "lucide-react";

import type {
  IPoint
} from "@/shared/utils/geometry";

interface IProps {
  icon: LucideIcon;
  from: IPoint;
  to: IPoint;
  color: string;
  size: number;
  duration: number;
  reduced: boolean;
}

/**
 * 通过合成器一次性播放道具，不按帧刷新桌面组件树。
 * @param props 起止位置、绘制样式和时长。
 * @returns 透明的道具层。
 */
export default function MovingProp(props: IProps): JSX.Element {
  const ref = useRef<SVGSVGElement>(null);

  const {
    icon: Icon, from, to, size, color, duration, reduced
  } = props;

  useLayoutEffect(() => {
    const move = ref.current?.animate([
      {
        transform: "translate(0,0)"
      },
      {
        transform: reduced ? "none" : `translate(${to.x - from.x}px,${to.y - from.y}px)`
      }
    ], {
      duration,
      fill: "forwards"
    });

    return () => {
      move?.cancel();
    };
  }, [
    from,
    to,
    duration,
    reduced
  ]);

  return (
    <Icon
      ref={ref}
      aria-hidden
      size={size}
      color={color}
      fill="white"
      style={{
        position: "fixed",
        pointerEvents: "none",
        zIndex: 4,
        left: from.x - size / 2,
        top: from.y - size / 2,
        filter: "drop-shadow(0 1px 2px #2f294633)"
      }} />
  );
}
