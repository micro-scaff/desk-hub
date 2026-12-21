import {
  useEffect,
  useEffectEvent,
  useRef
} from "react";
import type {
  RefObject
} from "react";

/** 选择月历日期后焦点在表单外，保存与取消仍需作用在当前日程上。 */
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
