import {
  ipcRenderer
} from "electron";

type TSource = "tasks" | "calendar";

type TListener = (id: string) => void;

const listeners = new Map<TSource, TListener>();

const pending = new Map<TSource, string>();

ipcRenderer.on("agenda:open", (_event, type: TSource, id: string) => {
  const listener = listeners.get(type);

  if (listener) {
    listener(id);
  } else {
    pending.set(type, id);
  }
});

/**
 * 页面按需加载，等目标工具已读入记录且未编辑其他内容后才交付最近一次跳转。
 * @param type 目标工具。
 * @param callback 在对应工具中打开记录。
 * @returns 解除当前订阅的方法。
 */
export default function onAgendaOpen(type: TSource, callback: (id: string) => void): () => void {
  listeners.set(type, callback);
  const id = pending.get(type);

  if (id) {
    pending.delete(type);
    callback(id);
  }

  return () => {
    listeners.delete(type);
  };
}
