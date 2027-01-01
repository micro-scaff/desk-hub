/**
 * 在录制开始时确定列表名称、磁盘名称与独立的素材目录。
 */
import {
  randomUUID
} from "node:crypto";
import {
  mkdir
} from "node:fs/promises";

import recordingName from "../../utils/recordingName";
import type TEntry from "./TEntry";
import folderKey from "./folderKey";
import recordingFolder from "./recordingFolder";

/**
 * 排他创建素材目录，已有文件、目录或链接都视为重名，保留实际开始时间。
 * @param directory 录制素材的父目录。
 * @param name 列表显示的本地时间。
 * @returns 实际取得的目录名与目录标识。
 */
async function reserve(directory: string, name: string): Promise<Pick<TEntry, "fileStem" | "folderKey">> {
  const base = name.replaceAll(/[ :]/gu, "-");

  for (let number = 1; ; number++) {
    const fileStem = number === 1 ? base : `${base}-${number}`;

    const path = recordingFolder(directory, fileStem);

    if (!path) {
      throw new Error("无效的录制目录。");
    }

    try {
      // eslint-disable-next-line no-await-in-loop -- 只有当前名称已占用时才使用下一个序号。
      await mkdir(path, {
        mode: 0o700
      });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") {
        continue;
      }

      throw error;
    }

    // eslint-disable-next-line no-await-in-loop -- 仅在成功创建目录后读取一次标识。
    const key = await folderKey(path);

    if (!key) {
      throw new Error("录制目录已改变。");
    }

    return {
      fileStem,
      folderKey: key
    };
  }
}

/**
 * 生成本次录制的恢复信息，录制编号只用于内部索引和播放地址。
 * @param root 索引目录。
 * @param directory 录制素材位置。
 * @param audioOnly 是否仅录音。
 * @returns 尚未开始接收片段的初始记录。
 */
export default async function beginEntry(root: string, directory: string, audioOnly: boolean): Promise<TEntry> {
  const created = Date.now();

  const name = recordingName(created);

  await mkdir(root, {
    recursive: true,
    mode: 0o700
  });
  await mkdir(directory, {
    recursive: true
  });
  const folder = await reserve(directory, name);

  return {
    ...folder,
    directory,
    id: randomUUID(),
    audioOnly,
    created,
    name,
    sealed: false,
    recovered: true,
    systemVolume: 1,
    micVolume: 1,
    cues: [],
    urls: {
      video: ""
    },
    size: 0,
    duration: 0
  };
}
