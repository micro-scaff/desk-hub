import {
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

/**
 * 仅将消息内容传入页面，避免向渲染进程暴露原始 IPC 事件。
 * @param channel 预加载脚本指定的消息通道。
 * @param callback 接收消息数据的页面回调。
 * @returns 使用原监听器引用注销本次订阅的函数。
 */
export default function listen<T>(channel: string, callback: (value: T) => void): () => void {
  const handler = (_event: IpcRendererEvent, value: T): void => {
    return callback(value);
  };

  ipcRenderer.on(channel, handler);

  return () => {
    ipcRenderer.removeListener(channel, handler);
  };
}
