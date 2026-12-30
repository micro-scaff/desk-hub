import {
  useEffect
} from "react";

interface ISearchShortcut {
  label: string;
  keys: string;
}

/**
 * 截图优先使用已注册的系统快捷键。必要时为窗口内搜索加上 Shift。
 * @param open 打开工具搜索面板的回调。
 * @param shift 是否需要额外按下 Shift 键。
 * @returns 当前搜索快捷键的展示信息。
 */
export default function useSearchShortcut(open: () => void, shift: boolean): ISearchShortcut {
  const {
    mac
  } = window.deskHub;

  useEffect(() => {
    function focusSearch(event: KeyboardEvent): void {
      const command = mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;

      if (!command || event.altKey || event.shiftKey !== shift || event.code !== "KeyK"
        || event.defaultPrevented || event.isComposing) {
        return;
      }

      const dialog = document.querySelector("dialog[open]");

      if (dialog) {

        // 已打开搜索时再次按下快捷键可以覆盖原查询，其它对话框不响应。
        const input = dialog.querySelector<HTMLInputElement>("input[aria-controls='tool-matches']");

        if (input) {
          event.preventDefault();
          input.focus();
          input.select();
        }

        return;
      }

      event.preventDefault();
      open();
    }

    window.addEventListener("keydown", focusSearch);

    return () => {
      window.removeEventListener("keydown", focusSearch);
    };
  }, [
    open,
    mac,
    shift
  ]);

  return {
    keys: `${mac ? "Meta" : "Control"}+${shift ? "Shift+" : ""}K`,
    label: `${mac ? "⌘" : "Ctrl"} ${shift ? "⇧ " : ""}K`
  };
}
