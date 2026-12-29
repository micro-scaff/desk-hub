import type {
  BrowserWindow
} from "electron";

import {
  createRequire
} from "node:module";
import {
  join
} from "node:path";

interface IMacPanel {
  preventActivation: (handle: Buffer) => boolean;
}

/**
 * 为即将显示的 macOS 面板补上原生点击保护，失败时保留 Electron 的默认行为。
 * @param win 已创建且尚未显示的非激活面板。
 * @returns {void} 无返回值。
 */
export default function preventPanelActivation(win: BrowserWindow): void {
  try {
    const binding = createRequire(__filename)(join(__dirname, "mac-panel.node")) as IMacPanel;

    if (!binding.preventActivation(win.getNativeWindowHandle())) {
      console.warn("当前系统无法为浮层设置原生点击保护。");
    }
  } catch (error) {
    console.warn("无法加载浮层点击保护，继续使用默认面板。", error);
  }
}
