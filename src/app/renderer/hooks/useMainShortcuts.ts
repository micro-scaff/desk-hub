/**
 * 跟踪主窗口的全局截图快捷键注册结果。
 */
import {
  useEffect,
  useState
} from "react";

import type {
  ISettings
} from "@/settings/schema";

interface IMainShortcuts {
  available: boolean;
  warning: boolean;
  dismiss: () => void;
}

/**
 * 为引导和主窗口警告提供一致的快捷键状态。关闭警告不改变实际可用性。
 * @param prefs 当前本机设置。
 * @returns 全局截图注册状态和警告控制方法。
 */
export default function useMainShortcuts(prefs: ISettings): IMainShortcuts {
  const [
    available,
    setAvailable
  ] = useState(true);

  const [
    dismissed,
    setDismissed
  ] = useState<string>();

  useEffect(() => {
    let current = true;

    void window.deskHub.shortcutAvailable().then(value => {
      if (!current) {
        return;
      }

      setAvailable(value);

      if (value) {
        setDismissed(undefined);
      }
    });

    return () => {
      current = false;
    };
  }, [
    prefs
  ]);

  return {
    available,
    warning: !available && prefs.shortcut !== dismissed,
    dismiss: () => {
      setDismissed(prefs.shortcut);
    }
  };
}
