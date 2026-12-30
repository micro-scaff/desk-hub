import {
  useEffect,
  useEffectEvent,
  useRef
} from "react";
import type {
  RefObject
} from "react";

/**
 * 让日程表单在焦点移到月历后仍可响应保存和取消快捷键。
 * @param busy 是否正在保存，保存期间暂停快捷键。
 * @param deleting 是否正在确认删除，此时禁用保存快捷键。
 * @param cancel 按下 Escape 时触发的退出操作。
 * @returns 用于提交表单和定位标题输入框的表单引用。
 */
export default function useEditorKeys(busy: boolean, deleting: boolean, cancel: () => void): RefObject<HTMLFormElement | null> {
  const ref = useRef<HTMLFormElement>(null);

  const handle = useEffectEvent((event: KeyboardEvent) => {
    const form = ref.current;

    if (!form?.offsetWidth || event.defaultPrevented || event.isComposing || document.querySelector("dialog[open], [data-floating-panel]")) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();

      if (!busy) {
        cancel();
      }
    } else if (!deleting && (event.metaKey || event.ctrlKey) && event.code === "KeyS") {
      event.preventDefault();

      if (!busy) {
        const title = form.querySelector<HTMLInputElement>("input[required]");

        if (title && !title.value.trim()) {
          title.focus();
        } else {
          form.requestSubmit();
        }
      }
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", handle);

    return () => {
      window.removeEventListener("keydown", handle);
    };
  }, []);

  return ref;
}
