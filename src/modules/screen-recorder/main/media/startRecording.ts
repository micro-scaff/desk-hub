/**
 * 将录制目录和索引的异步创建绑定到发起请求的主窗页面。
 */
import {
  rmdir,
  unlink
} from "node:fs/promises";
import {
  join
} from "node:path";

import type TEntry from "./TEntry";
import type createIndex from "./createIndex";
import beginEntry from "./beginEntry";
import folderKey from "./folderKey";

/**
 * 只回收尚未交付给录制端的空目录，不删除用户放入的文件或同名新目录。
 * @param entry 本次启动创建的素材记录。
 * @returns {Promise<void>} 空目录回收完毕。
 */
async function discardEmpty(entry: TEntry): Promise<void> {
  const folder = join(entry.directory, entry.fileStem);

  if (entry.folderKey && await folderKey(folder) === entry.folderKey) {
    await rmdir(folder);
  }
}

/**
 * 逐阶段核对页面是否仍有效，重载或崩溃后不允许旧请求重新占用录制名额。
 * @param root 私有索引目录。
 * @param preferred 获取当前选择的素材保存目录。
 * @param active 已交付的录制会话。
 * @param storage 私有索引的串行写入接口。
 * @returns 创建录制和放弃当前页面会话的方法。
 */
export default function startRecording(
    root: string,
    preferred: () => Promise<string>,
    active: Map<string, TEntry>,
    storage: ReturnType<typeof createIndex>
): {
  begin: (audioOnly: boolean) => Promise<string>;
  abandon: () => void;
} {
  let lifetime = new AbortController();

  let generation = 0;

  return {

    /**
     * 排队前记住页面，索引创建完成后才向该页面交付编号。
     * @param audioOnly 是否仅录音。
     * @returns 已准备好接收音视频分段的录制编号。
     */
    begin(audioOnly) {
      const {
        signal
      } = lifetime;

      // 旧页等待掉线磁盘恢复时，不要阻塞新页选择其他保存位置。
      return storage.serialize(`begin:${generation}`, async () => {
        signal.throwIfAborted();

        if (active.size > 0) {
          throw new Error("请先停止当前录制。");
        }

        const directory = await preferred();

        signal.throwIfAborted();
        const entry = await beginEntry(root, directory, audioOnly);

        let written = false;

        try {
          signal.throwIfAborted();
          await storage.save(entry);
          written = true;
          signal.throwIfAborted();
          active.set(entry.id, entry);

          return entry.id;
        } catch (error) {
          await Promise.allSettled([
            discardEmpty(entry),
            written && unlink(storage.index(entry.id))
          ]);

          throw error;
        }
      });
    },

    /**
     * 取消尚未交付的任务，已开始写入的素材留待历史记录恢复。
     * @returns {void} 无返回值。
     */
    abandon() {
      lifetime.abort();
      lifetime = new AbortController();
      generation++;
      active.clear();
    }
  };
}
