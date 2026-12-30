import {
  useEffect
} from "react";

import type {
  IBoardControls
} from "../types";

/**
 * 在画板活动时处理对象选择、复制、删除和折线编辑快捷键。
 * @param props 画板的键盘操作配置。
 * @param props.tool 当前工具。
 * @param props.objects 选中的标注。
 * @param props.marks 全部标注。
 * @param props.choose 更新选择的回调。
 * @param props.remove 删除选中项的回调。
 * @param props.duplicate 复制选中项的回调。
 * @param props.canvas 画布元素引用。
 * @param props.setTool 切换工具的回调。
 * @param props.overlay 是否处于截图浮层。
 * @param line 是否正在绘制折线。
 * @param finish 提交或放弃折线的回调。
 * @returns {void} 无返回值。
 */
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
        document.querySelector("dialog[open], [data-floating-panel], [data-confirm-clear]") ||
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
