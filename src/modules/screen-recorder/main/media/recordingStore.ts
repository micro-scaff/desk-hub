/**
 * 管理录制目录、分轨写入和历史记录。
 */
import {
  mkdir,
  readdir,
  rm,
  rmdir
} from "node:fs/promises";
import {
  join
} from "node:path";

import availableSpace from "./availableSpace";
import beginEntry from "./beginEntry";
import appendChunk from "./appendChunk";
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
 * 按录制时间分目录保存媒体，内部编号继续关联索引、播放地址和编辑草稿。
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

    /**
     * 向已分配的录制目录按顺序写入分段。
     * @param id 当前录制编号。
     * @param track 轨道名称。
     * @param bytes 编码分段内容。
     * @returns 完成写入时结束。
     */
    chunk(id, track, bytes) {
      return serialize(id, async () => {
        const entry = active.get(id);

        if (!entry || !(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > 128 * 1024 * 1024) {
          throw new Error("录制任务或分段无效。");
        }

        await appendChunk(entry, track, bytes);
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

    /**
     * 按索引清理该次录制的轨道，保留用户另存的文件。
     * @param id 要删除的录制编号。
     * @returns 轨道及私有索引清理完成后结束。
     */
    remove(id) {
      return serialize(id, async () => {
        const {
          directory, fileStem
        } = await read(id);

        active.delete(id);
        await Promise.all(tracks.map(async track => {
          const path = trackPath(directory, fileStem, track);

          await rm(path, {
            force: true
          });
          await rm(`${path}.backup`, {
            force: true
          });
        }));
        await rmdir(join(directory, fileStem)).catch(() => {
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
