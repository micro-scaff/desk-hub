import {
  useEffect,
  useState
} from "react";

import type {
  ISettings
} from "@/settings/schema";

interface IMainShortcuts {
  available: boolean;
  alternateSearch: boolean;
  warning: boolean;
  dismiss: () => void;
}

/**
 * 为侧栏、引导和主窗口警告提供一致的快捷键状态。关闭警告不改变实际可用性。
 * @param prefs 当前本机设置。
 * @returns 搜索组合键的冲突处理和全局截图注册状态。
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
    alternateSearch: prefs.enabled.screenshot && prefs.shortcut === (window.deskHub.mac ? "Command+K" : "Control+K"),
    warning: !available && prefs.shortcut !== dismissed,
    dismiss: () => {
      setDismissed(prefs.shortcut);
    }
  };
}
