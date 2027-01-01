/**
 * 应用贴图窗口的缩放、置顶和透明度设置。
 */
import {
  screen
} from "electron";

import {
  clamp
} from "@/shared/utils/geometry";

import type {
  IPinView,
  TPinCommand
} from "../../types";
import type IPin from "./IPin";
import setPinned from "./setPinned";
import {
  zoomLayout
} from "./geometry";

/**
 * 调整贴图窗口视图，增量缩放以光标为中心。
 * @param pin 待调整的贴图。
 * @param action 要执行的窗口命令。
 * @param delta 缩放或透明度增量。
 * @returns 调整后的贴图视图状态。
 */
export default function adjustPin(pin: IPin, action: TPinCommand, delta: number): IPinView {
  const {
    win, size
  } = pin;

  if (!Number.isFinite(delta)) {
    throw new TypeError("贴图参数无效。");
  }

  switch (action) {
    case "toggle": {
      setPinned(win, !pin.pinned, pin.spaces);
      pin.pinned = win.isAlwaysOnTop();

      break;
    }
    case "opacity": {
      pin.opacity = clamp(pin.opacity + delta, 0.2, 1);
      win.setOpacity(pin.opacity);

      break;
    }
    case "zoom":
    case "reset":
    case "actual": {
      const current = win.getBounds();

      const cursor = action === "zoom" ? screen.getCursorScreenPoint() : undefined;

      const display = cursor ? screen.getDisplayNearestPoint(cursor) : screen.getDisplayMatching(current);

      const scale = action === "zoom" ? pin.scale * Math.exp(clamp(delta, -1, 1)) : (action === "actual" ? 1 : pin.originalScale);

      const next = zoomLayout(pin.thumb?.region ?? size, current, display.workArea, scale, cursor);

      win.setBounds(next.bounds);
      pin.scale = next.scale;
      pin.stretch = false;

      if (action === "reset") {
        pin.opacity = 1;
        win.setOpacity(1);
      }

      break;
    }
    default: {
      throw new Error("未知的贴图操作。");
    }
  }

  return {
    scale: pin.scale,
    opacity: pin.opacity,
    pinned: pin.pinned
  };
}
