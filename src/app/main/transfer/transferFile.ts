import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  open
} from "node:fs/promises";
import {
  basename,
  extname
} from "node:path";
import {
  TextDecoder
} from "node:util";

import {
  decodeCsv,
  encodeCsv
} from "./csv";
import type ICsvSnapshot from "./ICsvSnapshot";
import type ISnapshot from "./ISnapshot";
import replaceFiles from "./replaceFiles";

interface IFile {
  name: string;
  data: ICsvSnapshot;
}

const filters = [
  {
    name: "DeskHub CSV",
    extensions: [
      "csv"
    ]
  }
];

const limit = 32 * 1024 * 1024;

function encode(snapshot: ISnapshot): string {
  const text = encodeCsv(snapshot);

  if (Buffer.byteLength(text) > limit) {
    throw new Error("迁移数据超过 32 MB，无法生成可导入的 CSV。");
  }

  return text;
}

async function read(path: string): Promise<string> {
  try {
    const file = await open(path, "r");

    try {
      const info = await file.stat();

      if (!info.isFile() || info.size > limit) {
        throw new Error("文件类型或大小不符");
      }

      return new TextDecoder("utf-8", {
        fatal: true
      }).decode(await file.readFile());
    } finally {
      await file.close();
    }
  } catch (error) {
    throw new Error("无法读取文件，请选择不超过 32 MB 的 UTF-8 CSV 文件。", {
      cause: error
    });
  }
}

const transferFile = {
  encode,
  async pick(main: BrowserWindow): Promise<IFile | null> {
    const {
      canceled, filePaths
    } = await dialog.showOpenDialog(main, {
      title: "导入 DeskHub 数据",
      properties: [
        "openFile"
      ],
      filters
    });

    const [
      path
    ] = filePaths;

    if (canceled || !path) {
      return null;
    }

    if (extname(path).toLowerCase() !== ".csv") {
      throw new Error("请选择 DeskHub 导出的 CSV 文件。");
    }

    const text = await read(path);

    try {
      return {
        name: basename(path),
        data: decodeCsv(text)
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message.replace("，请检查本地存档", "") : "数据格式无效";

      throw new Error(`无法导入此 CSV，${reason}`, {
        cause: error
      });
    }
  },
  async save(main: BrowserWindow, snapshot: () => ISnapshot): Promise<boolean> {
    const date = new Date();

    const name = [
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate()
    ].map(part => {
      return String(part).padStart(2, "0");
    }).join("-");

    const {
      canceled, filePath
    } = await dialog.showSaveDialog(main, {
      title: "导出 DeskHub 数据",
      defaultPath: `DeskHub-${name}.csv`,
      filters
    });

    if (canceled || !filePath) {
      return false;
    }

    if (extname(filePath).toLowerCase() !== ".csv") {
      throw new Error("请将文件保存为 .csv 格式。");
    }

    replaceFiles([
      {
        path: filePath,
        text: encode(snapshot())
      }
    ]);

    return true;
  }
};

export default transferFile;
