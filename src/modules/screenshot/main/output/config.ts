import {
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync
} from "node:fs";
import {
  join,
  dirname
} from "node:path";

import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";

// 空目录代表跟随本机的系统图片目录，不把自动解析的绝对路径写入配置。
type TStored = Omit<IOutputSettings, "usingDefault">;

const initial: TStored = {
  hideMainWindow: false,
  keepDesktopPets: false,
  directory: "",
  automatic: [],
  detectWindows: true,
  listary: false
};

function parse(input: Partial<TStored>): TStored {
  const {
    hideMainWindow, keepDesktopPets, automatic, detectWindows, listary
  } = input;

  if (
    typeof hideMainWindow !== "boolean" ||
    typeof keepDesktopPets !== "boolean" ||
    !Array.isArray(automatic) ||
    automatic.length > 4 ||
    new Set(automatic).size !== automatic.length ||
    automatic.some(item => {
      return ![
        "capture",
        "copy",
        "pin",
        "extract"
      ].includes(item);
    }) ||
    typeof detectWindows !== "boolean" ||
    typeof listary !== "boolean"
  ) {
    throw new Error("请检查截屏与贴图设置。");
  }

  return {
    ...initial,
    hideMainWindow,
    keepDesktopPets,
    automatic,
    detectWindows,
    listary
  };
}

/** 自定义目录只能来自本机的目录选择框。 */
const state = {
  path: "",
  value: initial
};

function open(root: string): void {
  state.path = join(root, "output.json");

  try {
    const saved = JSON.parse(readFileSync(state.path, "utf8")) as Partial<TStored>;

    if (typeof saved.directory !== "string") {
      throw new TypeError("设置损坏");
    }

    // 旧配置逐项补齐，保留已有的目录和自动保存设置。
    if (typeof saved.hideMainWindow !== "boolean") {
      saved.hideMainWindow = initial.hideMainWindow;
    }

    if (typeof saved.keepDesktopPets !== "boolean") {
      saved.keepDesktopPets = initial.keepDesktopPets;
    }

    if (typeof saved.detectWindows !== "boolean") {
      saved.detectWindows = initial.detectWindows;
    }

    state.value = {
      ...parse(saved),
      directory: saved.directory
    };
  } catch {
    state.value = initial;
  }
}

function save(next: TStored): TStored {
  mkdirSync(dirname(state.path), {
    recursive: true
  });
  writeFileSync(`${state.path}.tmp`, JSON.stringify(next), {
    mode: 0o600
  });
  renameSync(`${state.path}.tmp`, state.path);
  state.value = next;

  return state.value;
}

/**
 * 读取与原子更新本机的截屏和贴图配置。
 */
const config = {
  open,
  get: () => {
    return state.value;
  },
  update: (changes: Partial<Omit<TStored, "directory">>) => {
    return save({
      ...parse({
        ...state.value,
        ...changes
      }),
      directory: state.value.directory
    });
  },
  selectDirectory: (directory: string) => {
    return save({
      ...state.value,
      directory
    });
  }
};

export default config;
