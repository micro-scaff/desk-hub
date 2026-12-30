import {
  readFileSync
} from "node:fs";
import {
  join
} from "node:path";

import writeJson from "@/platform/storage/writeJson";
import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";

// 空目录代表跟随本机的系统图片目录，不把自动解析的绝对路径写入配置。
type TStored = Omit<IOutputSettings, "usingDefault">;

const initial: TStored = {
  hideMainWindow: false,
  keepDesktopPets: false,
  directory: "",
  automatic: [],
  detectWindows: true,
  disk: false,
  days: 7,
  listary: false
};

function parse(input: Partial<TStored>): TStored {
  const {
    hideMainWindow, keepDesktopPets, automatic, detectWindows, disk, days, listary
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
    typeof disk !== "boolean" ||
    typeof listary !== "boolean" ||
    !Number.isSafeInteger(days) ||
    !days ||
    days < 1 ||
    days > 365
  ) {
    throw new Error("请检查截屏与贴图设置。");
  }

  return {
    ...initial,
    hideMainWindow,
    keepDesktopPets,
    automatic,
    detectWindows,
    disk,
    days,
    listary
  };
}

/**
 * 自定义目录只能来自本机的目录选择框。
 */
const state = {
  path: "",
  value: initial
};

/**
 * 打开保存设置，补齐旧配置缺失的选项，文件不可用时采用默认值。
 * @param root 截图模块的数据目录。
 * @returns {void} 无返回值。
 */
function open(root: string): void {
  state.path = join(root, "output.json");

  try {
    const saved = JSON.parse(readFileSync(state.path, "utf8")) as Partial<TStored>;

    if (typeof saved.directory !== "string") {
      throw new TypeError("设置损坏");
    }

    // 旧配置逐项补齐，保留已有的目录、自动保存和历史设置。
    if (typeof saved.hideMainWindow !== "boolean") {
      saved.hideMainWindow = initial.hideMainWindow;
    }

    if (typeof saved.keepDesktopPets !== "boolean") {
      saved.keepDesktopPets = initial.keepDesktopPets;
    }

    if (typeof saved.detectWindows !== "boolean") {
      saved.detectWindows = initial.detectWindows;
    }

    // 只使用按需缓存的版本不含历史开关和天数，保留其余本机偏好。
    if (typeof saved.disk !== "boolean") {
      saved.disk = initial.disk;
    }

    if (!Number.isSafeInteger(saved.days) || !saved.days || saved.days < 1 || saved.days > 365) {
      saved.days = initial.days;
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
  writeJson.sync(state.path, next);
  state.value = next;

  return state.value;
}

/**
 * 读取与原子更新本机的截屏和贴图配置。
 */
const config = {
  open,

  /**
   * 读取当前生效的本机截图设置。
   * @returns 保留目录原始值的配置快照。
   */
  get: () => {
    return state.value;
  },

  /**
   * 校验并原子保存截图和贴图选项，保留原有目录。
   * @param changes 需要替换的非目录选项。
   * @returns 写入成功后的完整配置。
   */
  update: (changes: Partial<Omit<TStored, "directory">>) => {
    return save({
      ...parse({
        ...state.value,
        ...changes
      }),
      directory: state.value.directory
    });
  },

  /**
   * 保存系统目录选择框确认的路径。
   * @param directory 新保存目录，空字符串表示跟随系统图片目录。
   * @returns 更新保存位置后的配置。
   */
  selectDirectory: (directory: string) => {
    return save({
      ...state.value,
      directory
    });
  }
};

export default config;
