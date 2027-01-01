/**
 * 让普通截图和滚动截图浮层按同一设置处理取消操作。
 */
import {
  use,
  useEffect,
  useEffectEvent
} from "react";

import matchesSelectionKey from "../matchesSelectionKey";
import SelectionKeysContext from "../SelectionKeysContext";

/**
 * 在精确取点、控件和弹窗处理完按键后，取消当前浮层的下一层操作。
 * @param enabled 当前是否允许取消。
 * @param cancel 退出当前编辑状态或关闭浮层的回调。
 * @returns {void} 无返回值。
 */
export default function useSelectionCancel(enabled: boolean, cancel: () => void): void {
  const keys = use(SelectionKeysContext);

  const close = useEffectEvent(cancel);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    /**
     * 仅响应当前浮层尚未消费的取消组合键。
     * @param event 窗口键盘事件。
     * @returns {void} 无返回值。
     */
    function key(event: KeyboardEvent): void {
      if (!matchesSelectionKey(event, keys.cancel, window.deskHub.mac) || document.querySelector("dialog[open], [data-floating-panel]")) {
        return;
      }

      event.preventDefault();
      close();
    }

    window.addEventListener("keydown", key);

    return () => {
      window.removeEventListener("keydown", key);
    };
  }, [
    enabled,
    keys.cancel
  ]);
}
