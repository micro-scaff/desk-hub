/**
 * 读写数据迁移工作簿，用户确认文件后再加载 Excel 编解码器。
 */
import {
  dialog,
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  open
} from "node:fs/promises";
import {
  basename,
  extname,
  join
} from "node:path";

import saveExport from "@/platform/files/saveExport";

import type IImportSnapshot from "./IImportSnapshot";
import type ISnapshot from "./ISnapshot";
import collectImages from "./images/collectImages";

interface IFile {
  name: string;
  data: IImportSnapshot;
}

const filters = [
  {
    name: "DeskHub Excel",
    extensions: [
      "xlsx"
    ]
  }
];

async function read(path: string): Promise<Uint8Array> {
  try {
    const file = await open(path, "r");

    try {
      const info = await file.stat();

      if (!info.isFile()) {
        throw new Error("文件类型不符");
      }

      return await file.readFile();
    } finally {
      await file.close();
    }
  } catch (error) {
    throw new Error("无法读取文件，请选择 Excel（.xlsx）文件。", {
      cause: error
    });
  }
}

/**
 * 通过系统对话框读写 Excel 迁移文件，取消操作不会写入数据。
 */
const transferFile = {

  /**
   * 收集存档引用的原图并生成迁移工作簿。
   * @param snapshot 待导出的完整存档。
   * @returns 包含原图的 XLSX 文件字节。
   */
  async encode(snapshot: ISnapshot): Promise<Uint8Array> {
    const images = await collectImages(snapshot, join(app.getPath("userData"), "resources"));

    const {
      encodeExcel
    } = await import("./excel");

    return encodeExcel(snapshot, images);
  },

  /**
   * 选择并解析 DeskHub 导出的工作簿。
   * @param main 文件选择对话框的父窗口。
   * @returns 文件名和解析后的存档，取消选择时返回 null。
   */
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

    if (extname(path).toLowerCase() !== ".xlsx") {
      throw new Error("请选择 DeskHub 导出的 Excel（.xlsx）文件。");
    }

    const data = await read(path);

    try {
      const {
        decodeExcel
      } = await import("./excel");

      return {
        name: basename(path),
        data: await decodeExcel(data)
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message.replace("，请检查本地存档", "") : "数据格式无效";

      throw new Error(`无法导入此 Excel，${reason}`, {
        cause: error
      });
    }
  },

  /**
   * 确认保存路径后读取最新存档，编码期间目标有变化则终止导出。
   * @param main 保存对话框的父窗口。
   * @param snapshot 在用户确认保存后读取存档的函数。
   * @returns 成功写入时返回 true，用户取消时返回 false。
   */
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
      defaultPath: `DeskHub-${name}.xlsx`,
      filters
    });

    if (canceled || !filePath) {
      return false;
    }

    if (extname(filePath).toLowerCase() !== ".xlsx") {
      throw new Error("请将文件保存为 .xlsx 格式。");
    }

    const data = snapshot();

    await saveExport(filePath, () => {
      return transferFile.encode(data);
    }, true);

    return true;
  }
};

export default transferFile;
