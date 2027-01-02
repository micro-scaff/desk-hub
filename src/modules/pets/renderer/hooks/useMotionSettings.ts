/** 同步系统动态效果偏好，并在手动调整动作时通知二维引擎刷新。 */
import {
  useEffect,
  useMemo,
  useState
} from "react";

import type IAvatarProps from "../../types/avatar/IAvatarProps";

interface ISettings {
  reduced: boolean;
  refreshKey: unknown;
}

/**
 * 监听当前窗口的动态效果设置和宠物专属控制项。
 * @param props 各渲染器共用的动作和部件参数。
 * @returns 静态帧偏好与唤醒二维画布的标识。
 */
export default function useMotionSettings(props: IAvatarProps): ISettings {
  const [
    media
  ] = useState(() => {
    return window.matchMedia("(prefers-reduced-motion: reduce)");
  });

  const [
    reduced,
    setReduced
  ] = useState(media.matches);

  useEffect(() => {
    const update = (): void => {
      setReduced(media.matches);
    };

    media.addEventListener("change", update);

    return () => {
      media.removeEventListener("change", update);
    };
  }, [
    media
  ]);

  const refreshKey = useMemo(() => {
    return [
      props.refreshKey,
      props.gesture
    ];
  }, [
    props.refreshKey,
    props.gesture
  ]);

  return {
    reduced,
    refreshKey
  };
}
