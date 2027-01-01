/** 绑定便签窗口与存档，处理便签增删、编辑和置顶。 */
import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  WebContents
} from "electron";

import {
  randomUUID
} from "node:crypto";

import {
  writeData
} from "@/platform/storage";

import type {
  INote
} from "../types";
import {
  validNotes
} from "../utils";
import type INoteHost from "./INoteHost";
import list from "./readNotes";

interface INoteWindows {
  isNoteOpen: (id: string) => boolean;
  isNoteWindow: (sender: WebContents) => boolean;
}

/**
 * 每张便签只使用一个窗口，按发送窗口查找记录。
 * @param props 应用提供的窗口及编辑通知。
 * @param props.main 接收便签列表变更的主窗口。
 * @param props.create 按置顶偏好创建独立便签窗口。
 * @param props.onEdited 每次聚焦编辑后首次保存正文变更时的通知。
 * @returns 判断指定便签是否打开、消息是否来自便签窗口的方法。
 */
export function registerNotes({
  main, create, onEdited
}: INoteHost): INoteWindows {
  const windows = new Map<string, BrowserWindow>();

  const edited = new WeakSet<WebContents>();

  function save(items: INote[]): void {
    writeData("notes", items);

    if (!main.isDestroyed()) {
      main.webContents.send("notes:changed", items);
    }
  }

  /**
   * 用本次请求的同一份存档查找发送窗口对应的便签。
   * @param sender 请求所属的窗口内容。
   * @param items 已校验的便签快照，读取单张时按需加载。
   * @returns 发送窗口正在编辑的便签。
   */
  function current(sender: WebContents, items = list()): INote {
    const item = items.find(note => {
      return windows.get(note.id)?.webContents === sender;
    });

    if (!item) {
      throw new Error("便签已被删除或关闭。");
    }

    return item;
  }

  ipcMain.handle("notes:open", (event, id?: string) => {
    if (event.sender !== main.webContents) {
      throw new Error("请在主窗口打开便签。");
    }

    const items = list();

    const item = id
      ? items.find(note => {
        return note.id === id;
      })
      : {
        id: randomUUID(),
        text: "",
        tone: 0,
        pinned: true,
        modified: Date.now()
      };

    if (!item) {
      throw new Error("便签不存在。");
    }

    const existing = windows.get(item.id);

    if (existing) {
      existing.show();
      existing.focus();

      return;
    }

    if (!id) {
      save([
        item,
        ...items
      ]);
    }

    const win = create(item.pinned);

    windows.set(item.id, win);

    if (onEdited) {
      win.on("focus", () => {
        edited.delete(win.webContents);
      });
    }

    win.once("closed", () => {
      windows.delete(item.id);
    });
  });

  ipcMain.handle("notes:read", event => {
    return current(event.sender);
  });
  ipcMain.handle("notes:update", (event, patch: INote) => {
    const items = list();

    const note = current(event.sender, items);

    if (!validNotes([
      patch
    ]) || note.id !== patch.id) {
      throw new Error("便签内容无效。");
    }

    const updated: INote = {
      ...note,
      text: patch.text,
      tone: patch.tone,
      pinned: patch.pinned,
      modified: Date.now()
    };

    save(items.map(item => {
      return item.id === note.id ? updated : item;
    }));

    // 同一轮便签编辑只在首次保存正文变化时通知，置顶或配色操作不计。
    if (onEdited && note.text !== updated.text && !edited.has(event.sender)) {
      edited.add(event.sender);
      onEdited();
    }

    if (note.pinned !== updated.pinned) {
      windows.get(note.id)?.setAlwaysOnTop(updated.pinned);
    }
  });
  ipcMain.on("notes:close", event => {
    for (const win of windows.values()) {
      if (win.webContents === event.sender) {
        win.close();

        break;
      }
    }
  });
  ipcMain.handle("notes:remove", (event, id: string) => {
    if (event.sender !== main.webContents) {
      throw new Error("请在主窗口管理便签。");
    }

    save(list().filter(item => {
      return item.id !== id;
    }));
    windows.get(id)?.close();
  });

  return {
    isNoteOpen(id) {
      return windows.has(id);
    },
    isNoteWindow(sender) {
      for (const win of windows.values()) {
        if (!win.isDestroyed() && win.webContents === sender) {
          return true;
        }
      }

      return false;
    }
  };
}
