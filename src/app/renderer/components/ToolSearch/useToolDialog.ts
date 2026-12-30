import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

/**
 * 非模态对话框允许直接点击左侧栏。遮罩阻挡对画布的操作。
 * @param close 请求关闭面板的回调。
 * @param category 当前工具分类。
 * @param query 当前搜索词。
 * @returns 用于挂载工具库对话框的引用。
 */
export default function useToolDialog(
    close: () => void,
    category: string,
    query: string
): RefObject<HTMLDialogElement | null> {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;

    dialog?.show();

    return () => {
      return dialog?.close();
    };
  }, []);

  useLayoutEffect(() => {
    const dialog = ref.current;

    dialog?.querySelector("input")?.focus({
      preventScroll: true
    });
    dialog?.querySelector("#tool-matches")?.scrollTo(0, 0);
  }, [
    category,
    query
  ]);

  useLayoutEffect(() => {
    function escape(event: KeyboardEvent): void {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      close();
    }

    function outside(event: FocusEvent): void {
      if (
        !(event.target instanceof Element) ||
        ref.current?.contains(event.target) ||
        event.target.closest("#sidebar")
      ) {
        return;
      }

      close();
    }

    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", outside);

    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", outside);
    };
  }, [
    close
  ]);

  return ref;
}
