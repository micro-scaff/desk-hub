/** 在隔离桥中为庭院和桌面暴露按物种限定的临时试放能力。 */
import {
  ipcRenderer
} from "electron";

import type IAvatarProps from "../types/avatar/IAvatarProps";
import preview from "../model/cat/main/preload";
import subscribe from "./subscribe";
import type TPetKind from "../types/pet/TPetKind";

type TPreview = IAvatarProps["stage"] | null;

/** 只传输物种和阶段，既不改变存档，也不切换漫游状态。 */
const stages = {

  /**
   * 庭院临时覆盖指定物种的桌面年龄。
   * @param kind 试放的宠物。
   * @param stage 目标年龄，传入 null 结束该物种的试放。
   * @returns {void} 无返回值。
   */
  previewStage(kind: TPetKind, stage: TPreview): void {
    if (kind === "cat") {
      preview.previewCat(stage);
    } else {
      ipcRenderer.send("pets:previewStage", kind, stage);
    }
  },

  /**
   * 订阅后请求同一物种的当前值，避免双宠同屏时年龄串用。
   * @param kind 已经挂载的桌宠。
   * @param update 同步阶段，null 表示使用真实年龄。
   * @returns 解除监听的方法。
   */
  onStagePreview(kind: TPetKind, update: (stage: TPreview) => void): () => void {
    if (kind === "cat") {
      return preview.onCatPreview(update);
    }

    const off = subscribe("pets:stagePreview", (target: TPetKind, stage: TPreview) => {
      if (target === kind) {
        update(stage);
      }
    });

    void ipcRenderer.invoke("pets:syncStagePreview", kind).catch(console.warn);

    return off;
  }
};

export default stages;
