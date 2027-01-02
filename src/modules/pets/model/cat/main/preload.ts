/** 在隔离桥中暴露奶糖预览和清理会话的受限方法。 */
import {
  ipcRenderer
} from "electron";

import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import subscribe from "../../../ipc/subscribe";

type TPreview = IAvatarProps["stage"] | null;

/** 仅同步临时阶段，档案与运行模式仍由通用宠物接口管理。 */
const preview = {

  /**
   * 临时在已打开的桌面浮层上预览猫咪。
   * @param stage 成长阶段，传入 null 结束预览。
   * @returns {void} 无返回值。
   */
  previewCat: (stage: TPreview): void => {
    ipcRenderer.send("pets:previewCat", stage);
  },

  /**
   * 先订阅再请求当前阶段，覆盖浮层重载和重新打开的情况。
   * @param callback 同步当前预览阶段，null 表示使用原外观。
   * @returns 取消订阅的方法。
   */
  onCatPreview: (callback: (stage: TPreview) => void): (() => void) => {
    const off = subscribe("pets:catPreview", callback);

    void ipcRenderer.invoke("pets:syncCatPreview").catch(console.warn);

    return off;
  }
};

export default preview;
