import type {
  MouseEvent
} from "react";

import type {
  IToolPickerProps
} from "../../types";

/** 右键先让输入控件处理原生菜单。仅在空白画板上取消手势或退出截图。 */
export default function cancelContext(event: MouseEvent, polyline: IToolPickerProps["polyline"]): void {
  if (event.target instanceof Element && event.target.closest("dialog,input,textarea,select,[contenteditable],[role=toolbar],[data-capture-controls],[data-select],[data-color-field],[data-floating-panel]")) {
    return;
  }

  event.preventDefault();

  if (polyline.line) {
    polyline.finish(true);
  } else {
    window.deskHub.capture.cancel();
  }
}
