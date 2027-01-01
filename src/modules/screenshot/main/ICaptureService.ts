/**
 * 定义应用启动截图与控制待命浮层的接口。
 */
import type IScrollCapture from "@/shared/contracts/capture/IScrollCapture";

/**
 * 主进程用于启动普通或滚动截图、控制浮层预加载的服务接口。
 */
interface ICaptureService extends IScrollCapture {

  /**
   * 从快捷键、菜单或托盘启动普通截图。
   * @param fromTray 是否需要等待托盘菜单收起。
   * @param start 应用收到本次请求时的单调时钟读数，单位为毫秒。
   * @returns 本轮截图结束的信号。
   */
  start: (fromTray?: boolean, start?: number) => Promise<void>;

  /**
   * 根据工具启用状态预加载或释放空白截图浮层。
   * @param enabled 是否需要保留待命窗口。
   * @returns {void} 无返回值。
   */
  setEnabled: (enabled: boolean) => void;
}

export type { ICaptureService as default };
