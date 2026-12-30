import {
  dialog
} from "electron";

/**
 * 保存托盘贴图操作的入口，在用户点击时读取主窗口注册的回调。
 */
const pinTray = {

  /**
   * 从系统剪贴板创建贴图，由贴图服务启动时注册。
   * @returns 剪贴板内容处理完成的信号。
   */
  paste: undefined as (() => Promise<void>) | undefined,

  /**
   * 请求显示此前隐藏的贴图窗口。
   * @returns {void} 无返回值。
   */
  restore: undefined as (() => void) | undefined,

  /**
   * 执行当前注册的剪贴板贴图操作，失败时提示用户。
   * @returns 粘贴或错误提示处理完成的信号。
   */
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
