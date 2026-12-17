import {
  globalShortcut
} from "electron";

import {
  createRequire
} from "node:module";
import {
  join
} from "node:path";

interface IMacFn {
  register: (shortcut: string, callback: () => void) => number;
  unregister: (id: number) => void;
  fnPressed: () => boolean;
}

function bindings(): IMacFn {
  if (process.platform !== "darwin") {
    throw new Error("当前平台不支持 Fn 截图快捷键。");
  }

  return createRequire(__filename)(join(__dirname, "mac-fn.node")) as IMacFn;
}

const ids = new Map<string, number>();

/** Electron 不识别 Fn，绝不将带 Fn 的快捷键交给它解析为普通按键。 */
const captureShortcut = {
  register(key: string, capture: () => Promise<void>): boolean {
    if (!key.startsWith("Fn+")) {
      return globalShortcut.register(key, capture);
    }

    const id = bindings().register(key, () => {
      if (ids.get(key) === id) {
        void capture();
      }
    });

    if (!id) {
      return false;
    }

    ids.set(key, id);

    return true;
  },
  unregister(key: string): void {
    const id = ids.get(key);

    if (id) {
      ids.delete(key);
      bindings().unregister(id);
    } else if (!key.startsWith("Fn+")) {
      globalShortcut.unregister(key);
    }
  },
  unregisterAll(): void {
    for (const key of ids.keys()) {
      captureShortcut.unregister(key);
    }

    globalShortcut.unregisterAll();
  },
  fnPressed(): boolean {
    try {
      return bindings().fnPressed();
    } catch (error) {
      console.warn(error);

      return false;
    }
  }
};

export default captureShortcut;
