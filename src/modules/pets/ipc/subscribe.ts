/**
 * 限制宠物预加载订阅只向渲染页面传递业务数据。
 */
import {
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

/**
 * 注册仅由内部调用指定的频道，隔离原始 IPC 事件。
 * @param channel 订阅的桌宠频道。
 * @param callback 接收有效载荷的方法。
 * @returns 取消订阅的方法。
 */
export default function subscribe<T extends unknown[]>(channel: string, callback: (...args: T) => void): () => void {
  const handler = (_event: IpcRendererEvent, ...args: T): void => {
    callback(...args);
  };

  ipcRenderer.on(channel, handler);

  return () => {
    ipcRenderer.off(channel, handler);
  };
}
