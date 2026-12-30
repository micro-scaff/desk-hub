import {
  BrowserWindow,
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
  commitNames
} from "./files";
import type {
  IRenameFile
} from "./files";
import createRenamePlan from "./createRenamePlan";
import pickFiles from "./pickFiles";

interface ISession {
  id: string;
  files: IRenameFile[];
  plan: ReturnType<typeof createRenamePlan>;
}

/**
 * 每个窗口只保留当前批次，重新选文件或提交后轮换操作凭据。
 * @param onCommitted 整批文件重命名成功后的通知。
 * @returns {void} 无返回值。
 */
export default function registerRename(onCommitted?: () => void): void {
  const sessions = new WeakMap<WebContents, ISession>();

  const pending = new WeakSet<WebContents>();

  function update(sender: WebContents, files: IRenameFile[], previous?: string[]): IRenameBatch {
    const id = randomUUID();

    sessions.set(sender, {
      id,
      files,
      plan: createRenamePlan(files, previous)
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
      sessions.get(sender)?.plan.discard();
      const files = await pickFiles(parent);

      return files ? update(sender, files) : undefined;
    });
  });

  ipcMain.handle("rename:preview", ({
    sender
  }, id: string, rule: IRenameRule | "undo", reviewing: boolean) => {
    if (pending.has(sender)) {
      throw new Error("当前已有文件操作，请稍后重试。");
    }

    return lookup(sender, id).plan.preview(rule, reviewing);
  });

  ipcMain.on("rename:discard", ({
    sender
  }, id: string) => {
    const session = sessions.get(sender);

    if (session?.id === id) {
      session.plan.discard();
    }
  });

  ipcMain.handle("rename:commit", ({
    sender
  }, id: string, ticket: string) => {
    return exclusive(sender, async () => {
      const {
        files, plan
      } = lookup(sender, id);

      const {
        names, previous
      } = plan.take(ticket);

      if (sender.isDestroyed()) {
        return;
      }

      const batch = update(sender, await commitNames(files, names, previous === undefined), previous);

      onCommitted?.();

      return batch;
    });
  });
}
