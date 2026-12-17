import {
  dialog
} from "electron";

/** 托盘先于主窗口初始化，点击时才读取已注册的动作。 */
const pinTray = {
  paste: undefined as (() => Promise<void>) | undefined,
  restore: undefined as (() => void) | undefined,
  run: async (): Promise<void> => {
    try {
      await pinTray.paste?.();
    } catch (error) {
      await dialog.showMessageBox({
        type: "warning",
        title: "无法贴图",
        message: error instanceof Error ? error.message : "请重新复制后重试。"
      });
    }
  }
};

export default pinTray;
