/**
 * 管理录制目录、分轨写入和历史记录。
 */
import {
  appendFile,
  lstat,
  mkdir,
  readdir,
  rm,
  rmdir
} from "node:fs/promises";
import {
  join,
  dirname
} from "node:path";

import availableSpace from "./availableSpace";
import beginEntry from "./beginEntry";
import type {
  TTrack,
  IMedia,
  IRecording
} from "../../types";
import type TEntry from "./TEntry";
import createIndex from "./createIndex";
import trackPath from "./trackPath";
import finalize from "./finalize";

type TMethods = Pick<IMedia, "space" | "begin" | "chunk" | "finish" | "history" | "remove" | "saveDraft">;
type TStore = Pick<ReturnType<typeof createIndex>, "file" | "get"> & {
  methods: TMethods;
  abandon: () => void;
};

const tracks: TTrack[] = [
  "video",
  "system",
  "mic"
];

/**
 * 按录制编号分目录保存媒体，元数据只记录用户确认的磁盘位置和编辑状态。
 * @param root 私有索引目录。
 * @param preferred 查询用户选择的存储位置。
 * @returns 录制存储、恢复、草稿与受限文件解析服务。
 */
export default function recordingStore(root: string, preferred: () => Promise<string>): TStore {
  const active = new Map<string, TEntry>();

  const {
    read, save, serialize, file, get, index
  } = createIndex(root, active);

  const methods: TMethods = {

    /**
     * 录制中始终检查实际写入的磁盘，修改保存位置仅影响后续录制。
     * @returns 可用字节数，无法查询时返回负数。
     */
    async space() {
      return availableSpace(active.values().next().value?.directory ?? await preferred());
    },
    begin(audioOnly) {
      return serialize("begin", async () => {
        if (active.size > 0) {
          throw new Error("请先停止当前录制。");
        }

        const entry = await beginEntry(root, await preferred(), audioOnly);

        await save(entry);
        active.set(entry.id, entry);

        return entry.id;
      });
    },
    chunk(id, track, bytes) {
      return serialize(id, async () => {
        const entry = active.get(id);

        if (!entry || !(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > 128 * 1024 * 1024) {
          throw new Error("录制任务或分段无效。");
        }

        const path = trackPath(entry.directory, id, track);

        const parent = await lstat(dirname(path));

        const old = await lstat(path).catch(() => {
          return undefined;
        });

        if (!parent.isDirectory() || (old && !old.isFile())) {
          throw new Error("录制目录已改变。");
        }

        await appendFile(path, bytes, {
          mode: 0o600
        });
      });
    },
    finish(id, duration, cues, systemVolume, micVolume) {
      return serialize(id, async () => {
        const entry = active.get(id);

        if (!entry || !Number.isFinite(duration)) {
          throw new Error("录制会话已结束。");
        }

        active.delete(id);
        Object.assign(entry, {
          duration,
          cues,
          systemVolume,
          micVolume,
          recovered: false
        });
        const result = await finalize(entry);

        await save(entry);

        return result;
      });
    },
    async history() {
      await mkdir(root, {
        recursive: true,
        mode: 0o700
      });
      const files = await readdir(root);

      const records: IRecording[] = [];

      for (const name of files) {
        const id = name.slice(0, -5);

        if (!name.endsWith(".json") || id.length !== 36 || active.has(id)) {
          continue;
        }

        try {
          // eslint-disable-next-line no-await-in-loop -- 限制同时修复的录制数量。
          records.push(await serialize(id, () => {
            return get(id);
          }));
        } catch {

          // 可移动磁盘离线时保留索引，重新连接后可继续使用。
        }
      }

      return records.toSorted((a, b) => {
        return b.created - a.created;
      });
    },
    saveDraft(id, draft) {
      return serialize(id, async () => {
        const entry = await read(id);

        if (!entry.sealed || JSON.stringify(draft).length > 16_000_000) {
          throw new Error("字幕草稿过大或录制未完成。");
        }

        entry.draft = draft;
        await save(entry);
      });
    },
    remove(id) {
      return serialize(id, async () => {
        const {
          directory
        } = await read(id);

        active.delete(id);
        await Promise.all(tracks.map(async track => {
          const path = trackPath(directory, id, track);

          await rm(path, {
            force: true
          });
          await rm(`${path}.backup`, {
            force: true
          });
        }));
        await rmdir(join(directory, id)).catch(() => {
          return undefined;
        });
        await rm(index(id));
      });
    }
  };

  return {
    methods,
    file,
    get,
    abandon: active.clear.bind(active)
  };
}
