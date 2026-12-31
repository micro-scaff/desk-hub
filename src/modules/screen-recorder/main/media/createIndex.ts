import {
  lstat,
  readFile
} from "node:fs/promises";
import {
  join,
  dirname
} from "node:path";

import saveExport from "@/platform/files/saveExport";

import type {
  TTrack,
  IRecording
} from "../../types";
import trackPath from "./trackPath";
import finalize from "./finalize";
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

  const index = (id: string): string => {
    trackPath(root, id, "video");

    return join(root, `${id}.json`);
  };

  const save = (entry: TEntry): Promise<void> => {
    return saveExport(index(entry.id), Buffer.from(JSON.stringify(entry)));
  };

  const read = async (id: string): Promise<TEntry> => {
    const data = JSON.parse(await readFile(index(id), "utf8")) as TEntry;

    const folder = dirname(trackPath(data.directory, id, "video"));

    const stat = await lstat(folder);

    if (data.id !== id || !stat.isDirectory()) {
      throw new Error("录制目录已移动。");
    }

    return data;
  };

  const file: IIndex["file"] = async (id, track) => {
    const entry = await read(id);

    const path = trackPath(entry.directory, id, track);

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
