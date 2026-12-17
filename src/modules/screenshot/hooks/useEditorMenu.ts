import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  RefObject
} from "react";

interface IEditorMenu {
  rootRef: RefObject<HTMLDivElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  open: boolean;
  setOpen: (value: boolean) => void;
  close: () => void;
}

/** 标题栏和标注栏共用同一套外部点击、失焦提交和 Escape 返回逻辑。 */
export default function useEditorMenu(): IEditorMenu {
  const rootRef = useRef<HTMLDivElement>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);

  const [
    open,
    setOpen
  ] = useState(false);

  function close(): void {
    triggerRef.current?.focus();
    setOpen(false);
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    function outside(event: Event): void {

      // 调色板通过 portal 挂在 document.body，不能因焦点进入对话框而关闭。
      if (
        !(event.target instanceof Element) ||
        rootRef.current?.contains(event.target) ||
        event.target.closest("dialog[data-editor-palette]")
      ) {
        return;
      }

      if (document.activeElement instanceof HTMLInputElement && rootRef.current?.contains(document.activeElement)) {
        document.activeElement.blur();
      }

      setOpen(false);
    }

    function escape(event: KeyboardEvent): void {
      if (
        !rootRef.current?.offsetWidth ||
        event.defaultPrevented ||
        event.isComposing ||
        document.querySelector("dialog[open]")
      ) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    }

    document.addEventListener("focusin", outside);
    document.addEventListener("pointerdown", outside, {
      capture: true
    });
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("focusin", outside);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [
    open
  ]);

  return {
    rootRef,
    triggerRef,
    open,
    setOpen,
    close
  };
}
