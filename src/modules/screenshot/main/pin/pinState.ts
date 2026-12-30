import type IPinState from "../../types/IPinState";
import type IPin from "./IPin";
import type IPinSet from "./IPinSet";

/**
 * 将单张贴图的内容版本、预览范围和管理状态整理给渲染窗口。
 * @param set 提供全局背景和隔离显示状态的集合。
 * @param pin 请求状态的贴图。
 * @returns 贴图窗口可读取的状态快照。
 */
export default function pinState(set: IPinSet, pin: IPin): IPinState {
  return {
    ...pin.size,
    revision: pin.revision,
    canUndo: pin.history.length > 0,
    selected: pin.selected,
    solo: set.solo,
    scale: pin.scale,
    opacity: pin.opacity,
    pinned: pin.pinned,
    thumb: Boolean(pin.thumb),
    stretch: pin.stretch,
    region: pin.thumb?.region,
    card: pin.card,
    background: pin.background ?? set.background
  };
}
