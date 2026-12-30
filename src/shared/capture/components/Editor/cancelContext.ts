import type {
  MouseEvent
} from "react";

import type {
  IToolPickerProps,
  TOutput
} from "../../types";

/**
 * 右键优先交给输入控件和未结束的折线，否则退出截图。
 * @param event 画板上的右键事件。
 * @param polyline 当前折线工具。
 * @param output 请求关闭并备份正式选区的回调。
 * @returns {void} 无返回值。
 */
export default function cancelContext(event: MouseEvent, polyline: IToolPickerProps["polyline"], output: (action: TOutput) => Promise<void>): void {
  if (event.target instanceof Element && event.target.closest("dialog,input,textarea,select,[contenteditable],[role=toolbar],[data-capture-controls],[data-select],[data-color-field],[data-floating-panel]")) {
    return;
  }

  event.preventDefault();

  if (polyline.line) {
    polyline.finish(true);
  } else {
    void output("backup");
  }
}
