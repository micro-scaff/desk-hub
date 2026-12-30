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
  configure: (handle: Buffer, preventActivation: boolean) => boolean;
}

/**
 * 关闭 macOS 面板的系统出入场动画，按需补上原生点击保护。
 * @param win 已创建且尚未显示的非激活面板。
 * @param preventActivation 是否需要修复点击面板时激活应用的问题。
 * @returns {void} 无返回值。
 */
export default function configureMacPanel(win: BrowserWindow, preventActivation: boolean): void {
  try {
    const binding = createRequire(__filename)(join(__dirname, "mac-panel.node")) as IMacPanel;

    if (!binding.configure(win.getNativeWindowHandle(), preventActivation)) {
      console.warn("当前系统无法完成浮层窗口配置。");
    }
  } catch (error) {
    console.warn("无法加载原生窗口配置，继续使用默认面板。", error);
  }
}
