/**
 * 通过私有录制编号管理索引，读取素材时校验时间目录的身份。
 */
import {
  lstat,
  readFile
} from "node:fs/promises";
import {
  isAbsolute,
  join
} from "node:path";

import saveExport from "@/platform/files/saveExport";

import type {
  TTrack,
  IRecording
} from "../../types";
import trackPath from "./trackPath";
import finalize from "./finalize";
import folderKey from "./folderKey";
import recordingFolder from "./recordingFolder";
import recordingId from "./recordingId";
import type TEntry from "./TEntry";

interface IIndex {
  read: (id: string) => Promise<TEntry>;
  save: (entry: TEntry) => Promise<void>;
  serialize: <T>(id: string, task: () => Promise<T>) => Promise<T>;
  file: (id: string, track: TTrack) => Promise<{
    path: string;
    audioOnly: boolean;
  }>;
  get: (id: string) => Promise<IRecording>;
  index: (id: string) => string;
}

/**
 * 统一索引校验和按编号串行写入，避免录制和草稿操作互相覆盖。
 * @param root 主进程私有索引目录。
 * @param active 正在接收分块的录制表。
 * @returns 查询、保存与排队接口。
 */
export default function createIndex(root: string, active: Map<string, TEntry>): IIndex {
  const queue = new Map<string, Promise<unknown>>();

  function serialize<T>(id: string, task: () => Promise<T>): Promise<T> {
    const result = (queue.get(id) ?? Promise.resolve()).then(task, task);

    queue.set(id, result);

    const done = (): void => {
      if (queue.get(id) === result) {
        queue.delete(id);
      }
    };

    void result.then(done, done);

    return result;
  }

  /**
   * 只接受内部生成的 UUID，避免文件夹名或外部路径进入私有索引。
   * @param id 录制编号。
   * @returns 索引文件的绝对路径。
   */
  const index = (id: string): string => {
    if (!isAbsolute(root) || !recordingId(id)) {
      throw new Error("无效的录制编号。");
    }

    return join(root, `${id}.json`);
  };

  const save = (entry: TEntry): Promise<void> => {
    return saveExport(index(entry.id), Buffer.from(JSON.stringify(entry)));
  };

  /**
   * 校验索引中的目录名及目录标识，拒绝读取已被替换的同名目录。
   * @param id 录制编号。
   * @returns 当前录制的私有索引。
   */
  const read = async (id: string): Promise<TEntry> => {
    const data = JSON.parse(await readFile(index(id), "utf8")) as TEntry;

    const folder = recordingFolder(data.directory, data.fileStem);

    if (data.id !== id || !folder || !data.folderKey || data.folderKey !== await folderKey(folder)) {
      throw new Error("录制目录已移动。");
    }

    return data;
  };

  /**
   * 使用录制时写入索引的目录名解析媒体，不依赖当前时区。
   * @param id 录制编号。
   * @param track 需要读取的轨道。
   * @returns 已确认存在的媒体路径及录音模式。
   */
  const file: IIndex["file"] = async (id, track) => {
    const entry = await read(id);

    const path = trackPath(entry.directory, entry.fileStem, track);

    const stat = await lstat(path);

    if (!stat.isFile()) {
      throw new Error("没有可用的音视频轨道。");
    }

    return {
      path,
      audioOnly: entry.audioOnly
    };
  };

  const get = async (id: string): Promise<IRecording> => {
    if (active.has(id)) {
      throw new Error("请先停止当前录制。");
    }

    const entry = await read(id);

    const repair = !entry.sealed;

    const recording = await finalize(entry);

    if (repair) {
      await save(entry);
    }

    return recording;
  };

  return {
    read,
    save,
    serialize,
    file,
    get,
    index
  };
}
