/**
 * 管理 Electron 全局截图快捷键与 macOS 原生 Fn 热键的注册和释放。
 */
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
  fnPressed: (physicalOnly: boolean) => boolean;
}

function bindings(): IMacFn {
  if (process.platform !== "darwin") {
    throw new Error("当前平台不支持 Fn 截图快捷键。");
  }

  return createRequire(__filename)(join(__dirname, "mac-fn.node")) as IMacFn;
}

const ids = new Map<string, number>();

/**
 * 统一管理全局截图快捷键，含 Fn 的组合由 macOS 原生模块处理。
 */
const captureShortcut = {

  /**
   * 按组合键选择原生模块或 Electron 注册截图快捷键。
   * @param key 规范化后的快捷键组合。
   * @param capture 按键命中时发起截图的回调。
   * @returns 快捷键是否成功注册。
   */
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

  /**
   * 通过对应的注册渠道释放指定截图快捷键。
   * @param key 要注销的快捷键组合。
   * @returns {void} 无返回值。
   */
  unregister(key: string): void {
    const id = ids.get(key);

    if (id) {
      ids.delete(key);
      bindings().unregister(id);
    } else if (!key.startsWith("Fn+")) {
      globalShortcut.unregister(key);
    }
  },

  /**
   * 在应用退出前注销原生 Fn 组合与 Electron 全局快捷键。
   * @returns {void} 无返回值。
   */
  unregisterAll(): void {
    for (const key of ids.keys()) {
      captureShortcut.unregister(key);
    }

    globalShortcut.unregisterAll();
  },

  /**
   * 向原生模块查询 Fn 键状态。
   * @param physicalOnly 是否忽略系统附加的 Fn 标记，仅检查实体键。
   * @returns Fn 是否按下，无法读取时返回 false。
   */
  fnPressed(physicalOnly = false): boolean {
    try {
      return bindings().fnPressed(physicalOnly);
    } catch (error) {
      console.warn(error);

      return false;
    }
  }
};

export default captureShortcut;
