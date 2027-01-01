/**
 * 初始化单屏浮层的状态与首帧事件。
 */
import type {
  BrowserWindow,
  Display
} from "electron";

import type IScreenImage from "@/platform/screens/IScreenImage";

import hideOverlay from "./hideOverlay";
import type captureTiming from "./captureTiming";

interface IFrame {
  window: BrowserWindow;
  image?: IScreenImage;
  loaded: Promise<void>;
  ready: boolean;
  displayId: number;
  close: () => void;
  timing?: (stage: "sent" | "decoded" | "ready") => void;
}

/**
 * 绑定并清理本轮窗口事件，记录本屏图像的传输、解码和绘制时机。
 * @param window 本轮领取的浮层窗口。
 * @param display 本轮的目标屏幕。
 * @param loaded 用户触发后允许读取本屏首帧的信号。
 * @param index 本轮显示器序号，从 1 开始。
 * @param cancel 关闭任意活动窗口时取消整轮截图。
 * @param failed 加载或渲染失败时通知其他窗口。
 * @param mark 可选的本地诊断回调。
 * @returns 只在本轮有效的窗口与图像关联。
 */
export default function createOverlayFrame(
    window: BrowserWindow,
    display: Display,
    loaded: Promise<void>,
    index: number,
    cancel: () => void,
    failed: () => void,
    mark?: ReturnType<typeof captureTiming>
): IFrame {
  window.once("closed", cancel);
  window.webContents.once("render-process-gone", failed);
  window.webContents.once("did-fail-load", failed);
  const frame: IFrame = {
    window,
    loaded,
    ready: false,
    displayId: display.id,

    /**
     * 解除本帧监听并销毁窗口，防止触发下一轮取消。
     * @returns {void} 无返回值。
     */
    close(): void {
      if (window.isDestroyed()) {
        return;
      }

      window.off("closed", cancel);
      window.webContents.off("render-process-gone", failed);
      window.webContents.off("did-fail-load", failed);
      hideOverlay(window, "close");
    }
  };

  if (mark?.screen) {
    frame.timing = stage => {
      mark.screen(index, stage);
    };
  }

  return frame;
}
