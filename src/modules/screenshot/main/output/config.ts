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

const initial: IOutputSettings = {
  directory: "",
  application: "",
  args: [],
  automatic: [],
  disk: false,
  days: 7,
  listary: false
};

function parse(input: Partial<IOutputSettings>): IOutputSettings {
  const {
    args, automatic, disk, days, listary
  } = input;

  if (
    !Array.isArray(args) ||
    args.length > 32 ||
    args.some(arg => {
      return typeof arg !== "string" || arg.length > 1024 || arg.includes("\0");
    }) ||
    !Array.isArray(automatic) ||
    automatic.length > 3 ||
    automatic.some(item => {
      return ![
        "copy",
        "pin",
        "extract"
      ].includes(item);
    }) ||
    typeof disk !== "boolean" ||
    typeof listary !== "boolean" ||
    !Number.isSafeInteger(days) ||
    !days ||
    days < 1 ||
    days > 365
  ) {
    throw new Error("请检查保存期限或程序参数。");
  }

  return {
    ...initial,
    args,
    automatic,
    disk,
    days,
    listary
  };
}

/** 用户只能通过本机的文件选择框指定可写目录与可执行文件。 */
const state = {
  path: "",
  value: initial
};

function open(root: string): void {
  state.path = join(root, "output.json");

  try {
    const saved = JSON.parse(readFileSync(state.path, "utf8")) as IOutputSettings;

    if (typeof saved.application !== "string" || typeof saved.directory !== "string") {
      throw new TypeError("设置损坏");
    }

    state.value = {
      ...parse(saved),
      directory: saved.directory,
      application: saved.application
    };
  } catch {
    state.value = initial;
  }
}

function save(next: IOutputSettings): IOutputSettings {
  if (next.automatic.length > 0 && !next.directory) {
    throw new Error("请先选择截图目录。");
  }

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

const config = {
  open,
  get: () => {
    return state.value;
  },
  update: (changes: Partial<IOutputSettings>) => {
    return save({
      ...parse({
        ...state.value,
        ...changes
      }),
      directory: state.value.directory,
      application: state.value.application
    });
  },
  select: (key: "application" | "directory", file: string) => {
    return save({
      ...state.value,
      [key]: file,
      ...(key === "application" && {
        args: []
      })
    });
  }
};

export default config;
