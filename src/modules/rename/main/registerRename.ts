import {
  BrowserWindow,
  dialog,
  ipcMain
} from "electron";
import type {
  WebContents
} from "electron";

import {
  randomUUID
} from "node:crypto";
import {
  basename,
  dirname
} from "node:path";

import type {
  IRenameBatch,
  IRenameRule
} from "../types";
import {
  buildNames,
  commitNames,
  inspectNames
} from "./files";
import type {
  IRenameFile
} from "./files";
import pickFiles from "./pickFiles";

interface ISession {
  id: string;
  files: IRenameFile[];
  previous?: string[];
}

/** 每个窗口只保留当前批次，重新选文件或提交后轮换操作凭据，防止陈旧预览被执行。 */
export default function registerRename(): void {
  const sessions = new WeakMap<WebContents, ISession>();

  const pending = new WeakSet<WebContents>();

  function update(sender: WebContents, files: IRenameFile[], previous?: string[]): IRenameBatch {
    const id = randomUUID();

    sessions.set(sender, {
      id,
      files,
      previous
    });

    const items = files.map(({
      path
    }) => {
      return {
        name: basename(path),
        folder: basename(dirname(path))
      };
    });

    return {
      id,
      items,
      canUndo: Boolean(previous)
    };
  }

  function lookup(sender: WebContents, id: string): ISession {
    const session = sessions.get(sender);

    if (!session || session.id !== id) {
      throw new Error("文件列表已变更，请重新选择。");
    }

    return session;
  }

  async function exclusive(sender: WebContents, run: (parent: BrowserWindow) => Promise<IRenameBatch | undefined>): Promise<IRenameBatch | undefined> {
    const parent = BrowserWindow.fromWebContents(sender);

    if (!parent || pending.has(sender)) {
      throw new Error("当前已有文件操作，请稍后重试。");
    }

    pending.add(sender);

    try {
      return await run(parent);
    } finally {
      pending.delete(sender);
    }
  }

  ipcMain.handle("rename:pick", ({
    sender
  }) => {
    return exclusive(sender, async parent => {
      const files = await pickFiles(parent);

      return files ? update(sender, files) : undefined;
    });
  });

  ipcMain.handle("rename:preview", ({
    sender
  }, id: string, rule: IRenameRule) => {
    const {
      files
    } = lookup(sender, id);

    return inspectNames(files, buildNames(files, rule));
  });

  function submit(sender: WebContents, id: string, rule?: IRenameRule): Promise<IRenameBatch | undefined> {
    return exclusive(sender, async parent => {
      const {
        files, previous
      } = lookup(sender, id);

      const names = rule ? buildNames(files, rule) : previous;

      if (!names) {
        throw new Error("没有可撤销的操作。");
      }

      const current = files.map(file => {
        return basename(file.path);
      });

      const edits = names.flatMap((name, index) => {
        return name === current[index] ? [] : [
          `${current[index]} → ${name}`
        ];
      });

      if (edits.length === 0) {
        throw new Error("没有需要修改的文件名。");
      }

      const action = rule ? "重命名" : "恢复原名";

      const result = await dialog.showMessageBox(parent, {
        type: "question",
        buttons: [
          "取消",
          action
        ],
        cancelId: 0,
        defaultId: 0,
        message: `确认对 ${edits.length} 个文件执行「${action}」？`,
        detail: `${edits.slice(0, 3).join("\n") + (edits.length > 3 ? "\n…" : "")}\n\n文件将保留在原目录，不会覆盖同名文件。`
      });

      if (result.response !== 1 || sender.isDestroyed()) {
        return;
      }

      return update(sender, await commitNames(files, names), rule ? current : undefined);
    });
  }

  ipcMain.handle("rename:apply", ({
    sender
  }, id: string, rule: IRenameRule) => {
    return submit(sender, id, rule);
  });
  ipcMain.handle("rename:undo", ({
    sender
  }, id: string) => {
    return submit(sender, id);
  });
}
