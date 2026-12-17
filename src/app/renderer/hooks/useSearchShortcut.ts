import {
  useEffect
} from "react";
import type {
  RefObject
} from "react";

interface ISearchShortcut {
  label: string;
  keys: string;
}

/** 截图优先使用已注册的系统快捷键。必要时为窗口内搜索加上 Shift。 */
export default function useSearchShortcut(inputRef: RefObject<HTMLInputElement | null>, shift: boolean): ISearchShortcut {
  const {
    mac
  } = window.deskHub;

  useEffect(() => {
    function focusSearch(event: KeyboardEvent): void {
      const command = mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;

      if (!command || event.altKey || event.shiftKey !== shift || event.code !== "KeyK"
        || event.defaultPrevented || event.isComposing || document.querySelector("dialog[open]")) {
        return;
      }

      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    }

    window.addEventListener("keydown", focusSearch);

    return () => {
      window.removeEventListener("keydown", focusSearch);
    };
  }, [
    inputRef,
    mac,
    shift
  ]);

  return {
    keys: `${mac ? "Meta" : "Control"}+${shift ? "Shift+" : ""}K`,
    label: `${mac ? "⌘" : "Ctrl"} ${shift ? "⇧ " : ""}K`
  };
}
