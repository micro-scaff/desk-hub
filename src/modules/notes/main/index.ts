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
  readData,
  writeData
} from "@/platform/storage";

import type {
  INote
} from "../types";
import {
  validNotes
} from "../utils";

interface IHost {
  main: BrowserWindow;
  create: (pinned: boolean) => BrowserWindow;
}

interface INoteWindows {
  isNoteOpen: (id: string) => boolean;
  isNoteWindow: (sender: WebContents) => boolean;
}

/** 同一便签仅开一个编辑窗口。按发送窗口查找记录，不接受任意编号的跨窗口写入。 */
export function registerNotes({
  main, create
}: IHost): INoteWindows {
  const windows = new Map<string, BrowserWindow>();

  function list(): INote[] {
    const items = readData("notes") ?? [];

    if (!validNotes(items)) {
      throw new Error("便签存档格式有误，请检查本地数据。");
    }

    return items;
  }

  function save(items: INote[]): void {
    writeData("notes", items);

    if (!main.isDestroyed()) {
      main.webContents.send("notes:changed", items);
    }
  }

  function current(sender: WebContents): INote {
    const item = list().find(note => {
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
    win.once("closed", () => {
      windows.delete(item.id);
    });
  });

  ipcMain.handle("notes:read", event => {
    return current(event.sender);
  });
  ipcMain.handle("notes:update", (event, patch: INote) => {
    const note = current(event.sender);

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

    save(list().map(item => {
      return item.id === note.id ? updated : item;
    }));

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
