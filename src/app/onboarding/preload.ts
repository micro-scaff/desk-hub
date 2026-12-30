import {
  ipcRenderer
} from "electron";

import type {
  IHomePresentation,
  THomeContext,
  THomeOutcome
} from "./contracts";

/**
 * 首页展示桥接，仅向主进程传递触发场景或当前内容的确认结果。
 */
const homePresentation = {

  /**
   * 获取本次应展示的内容。
   * @param context 触发场景。
   * @returns 待展示的内容，无需展示时返回空值。
   */
  get(context: THomeContext): Promise<IHomePresentation | null> {
    return ipcRenderer.invoke("home-presentation:get", context);
  },

  /**
   * 确认用户已结束本次展示。
   * @param id 主进程签发的本次展示标识。
   * @param outcome 用户结束展示的方式。
   * @returns 保存成功时完成，失败时可使用同一标识重试。
   */
  complete(id: string, outcome: THomeOutcome): Promise<void> {
    return ipcRenderer.invoke("home-presentation:complete", id, outcome);
  },

  /**
   * 监听主窗口显示或从最小化状态恢复。
   * @param callback 窗口显示时的回调。
   * @returns 移除本次监听的函数。
   */
  onShow(callback: () => void): () => void {
    function notify(): void {
      callback();
    }

    ipcRenderer.on("home-presentation:show", notify);

    return () => {
      ipcRenderer.removeListener("home-presentation:show", notify);
    };
  }
};

export default homePresentation;
