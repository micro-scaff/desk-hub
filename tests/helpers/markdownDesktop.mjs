import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {
  registerHooks
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";

// 仅模拟 Electron，使用真实的窗口登记、预加载桥接、主进程处理器和临时文件。
const fake = `data:text/javascript,${encodeURIComponent(`
  export const app = { getPath(key) { return app[key]; } };
  export const shell = {
    opened: [],
    paths: [],
    async openExternal(url) { shell.opened.push(url); },
    async openPath(path) { shell.paths.push(path); return shell.error; }
  };
  const handlers = new Map();
  export const ipcMain = {
    handle(key, callback) { handlers.set(key, callback); },
    on(key, callback) { handlers.set(key, callback); }
  };
  export const ipcRenderer = {
    from(sender, senderFrame = sender.mainFrame) { this.event = { sender, senderFrame }; },
    async invoke(key, arg) { return handlers.get(key)(ipcRenderer.event, arg); }
  };
`)}`;

const loader = registerHooks({
  resolve(specifier, context, next) {
    return specifier === "electron"
      ? {
        shortCircuit: true,
        url: fake
      }
      : next(specifier, context);
  }
});

const {
  default: registerMarkdown
} = await import("@/shared/markdown/main");

const {
  default: markdown
} = await import("@/shared/markdown/preload");

const {
  registerNotes
} = await import("@/modules/notes/main");

const {
  app, ipcRenderer, shell
} = await import(fake);

loader.deregister();

/**
 * 建立临时资源目录并模拟主窗口与便签窗口的 Markdown 图片通信。
 * @param t 负责注册清理操作的测试上下文。
 * @returns 临时目录、两个窗口的消息端点和便签数据。
 */
async function setup(t) {
  const folder = await fs.mkdtemp(join(tmpdir(), "DeskHub 图片桥接-"));

  t.after(() => {
    return fs.rm(folder, {
      recursive: true,
      force: true
    });
  });
  app.userData = folder;
  shell.opened.length = 0;
  shell.paths.length = 0;
  shell.error = "";

  function makeWindow() {
    const win = {
      isDestroyed: t.mock.fn(),
      once(type, callback) {
        assert.equal(type, "closed");
        win.close = callback;
      },
      webContents: {
        mainFrame: {},
        send: t.mock.fn(),
        isDestroyed: t.mock.fn()
      }
    };

    return win;
  }

  const main = makeWindow();

  const note = makeWindow();

  const notes = registerNotes({
    main,
    create: () => {
      return note;
    }
  });

  registerMarkdown(main, notes.isNoteWindow);
  ipcRenderer.from(main.webContents);

  return {
    folder,
    main: main.webContents,
    note: note.webContents,
    notes
  };
}

export {
  ipcRenderer,
  markdown,
  setup,
  shell
};
