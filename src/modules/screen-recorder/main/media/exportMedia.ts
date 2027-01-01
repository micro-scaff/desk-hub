/**
 * 按录制目录的时间名称建议导出路径，并保护原始媒体轨道。
 */
import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  lstat,
  rename,
  rm
} from "node:fs/promises";
import {
  randomUUID
} from "node:crypto";
import {
  dirname,
  join
} from "node:path";

import suggestedFileName from "@/platform/files/suggestedFileName";

import type {
  IExport
} from "../../types";
import type recordingStore from "./recordingStore";
import createPainter from "./createPainter";
import encode from "./encode";

async function target(path: string): Promise<string> {
  try {
    const stat = await lstat(path, {
      bigint: true
    });

    if (!stat.isFile()) {
      throw new Error("请选择普通文件作为保存位置。");
    }

    return [
      stat.dev,
      stat.ino,
      stat.ctimeNs,
      stat.mtimeNs
    ].join("-");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return "";
    }

    throw error;
  }
}

/**
 * 以创建录制时确定的文件名和同秒序号建议导出位置，用户确认后编码并安全写入。
 * @param main 发起导出的主窗口。
 * @param store 本地录制索引。
 * @param id 录制标识。
 * @param options 导出选项。
 * @returns 用户未取消且保存成功时为真。
 */
export default async function exportMedia(main: BrowserWindow, store: ReturnType<typeof recordingStore>, id: string, options: IExport): Promise<boolean> {
  const record = await store.get(id);

  const {
    path: video
  } = await store.file(id, "video");

  const {
    format
  } = options;

  if (![
    "original",
    "mp4",
    "webm",
    "mp3",
    "wav",
    "gif"
  ].includes(format)) {
    throw new Error("导出格式不支持。");
  }

  const ext = format === "original" ? "webm" : format;

  const parent = dirname(dirname(video));

  const {
    canceled, filePath
  } = await dialog.showSaveDialog(main, {
    title: "导出录制",
    defaultPath: join(parent, suggestedFileName(`${record.fileStem}.${ext}`, false)),
    filters: [
      {
        name: ext.toUpperCase(),
        extensions: [
          ext
        ]
      }
    ]
  });

  if (canceled || !filePath) {
    return false;
  }

  const {
    path: mic
  } = record.urls.mic ? await store.file(id, "mic") : {};

  const {
    path: system
  } = record.urls.system ? await store.file(id, "system") : {};

  const old = await target(filePath);

  for (const path of [
    video,
    mic,
    system
  ]) {
    // eslint-disable-next-line no-await-in-loop -- 按顺序核对已存在目标是否为任一原始轨道。
    if (old && path && old === await target(path)) {
      throw new Error("请另选导出位置，不能覆盖原始轨道。");
    }
  }

  const pending = join(dirname(filePath), `.${randomUUID()}.${ext}`);

  try {
    await encode({
      video,
      mic,
      system
    }, pending, options, record.audioOnly, createPainter(main.webContents));

    if (await target(filePath) !== old) {
      throw new Error("保存期间目标文件已被更改，请重新选择位置。");
    }

    await rename(pending, filePath);

    return true;
  } finally {
    await rm(pending, {
      force: true
    });
  }
}
