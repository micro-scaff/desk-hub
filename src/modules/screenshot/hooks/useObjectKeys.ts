import {
  useEffect
} from "react";

import type {
  IBoardControls
} from "../types";
import hasEditorMenu from "./hasEditorMenu";

export default function useObjectKeys(
    {
      tool, objects, marks, choose, remove, duplicate, canvas, setTool, overlay
    }: IBoardControls & { overlay: boolean },
    line: boolean,
    finish: (cancel: boolean) => void
): void {
  useEffect(() => {
    function key(event: KeyboardEvent): void {
      if (
        event.isComposing ||
        event.defaultPrevented ||
        !canvas.current?.offsetWidth ||
        hasEditorMenu(canvas.current) ||
        document.querySelector("dialog[open]") ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }

      const command = event.ctrlKey || event.metaKey;

      const picking = tool === "object" || tool === "lasso";

      const defaultTool = overlay ? "select" : "object";

      if (line && (event.key === "Escape" || (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)))) {
        finish(event.key === "Escape");
      } else if (picking && command && event.code === "KeyA") {
        choose(marks.map(mark => {
          return mark.id ?? "";
        }));
      } else if (picking && objects.length > 0 && (event.key === "Delete" || event.key === "Backspace")) {
        remove();
      } else if (picking && objects.length > 0 && command && event.code === "KeyD") {
        duplicate();
      } else if (objects.length > 0 && event.key === "Escape") {
        choose([]);
      } else if (tool !== defaultTool && event.key === "Escape") {
        setTool(defaultTool);
      } else {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
    }

    window.addEventListener("keydown", key, {
      capture: true
    });

    return () => {
      return window.removeEventListener("keydown", key, true);
    };
  });
}
