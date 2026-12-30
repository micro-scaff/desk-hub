import type IHistoryData from "@/shared/contracts/capture/IHistoryData";
import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";

import type IHistoryEntry from "./IHistoryEntry";
import historyFiles from "./historyFiles";
import historyIndex from "./historyIndex";

const limit = 128 * 1024 * 1024;

interface ICacheStats {
  count: number;
  bytes: number;
}

/**
 * 管理已保存文件的引用、磁盘缓存和仅本次会话可编辑的副本。
 * 读写由截图模块的主进程队列串行调度。
 */
export default class History {
  private readonly dir: string;

  private items: IHistoryEntry[] = [];

  /**
   * @param dir 截图历史的本机专用目录。
   */
  constructor(dir: string) {
    this.dir = dir;
  }

  private async trim(target: "cached" | "editable"): Promise<void> {
    let size = 0;

    let count = 0;

    const excess = this.items.filter(item => {
      if (item[target] === false) {
        return false;
      }

      size += item.size;

      return ++count > 24 || size > limit;
    });

    for (const item of excess.toReversed()) {
      // eslint-disable-next-line no-await-in-loop -- 顺序清理，失败时从未删除的记录继续。
      await this.remove(item.id);
    }
  }

  /**
   * 恢复历史，超出限额时从最早的缓存开始清理。
   * @returns 加载和清理完成信号。
   */
  async open(): Promise<void> {
    this.items = await historyIndex.open(this.dir);
    await this.trim("cached");
  }

  /**
   * @returns 按时间倒序排列的历史摘要。
   */
  list(): IHistoryItem[] {
    return this.items.map(({
      id, created, width, height, saved, cached, editable
    }) => {
      return {
        id,
        created,
        width,
        height,
        saved,
        cached,
        editable
      };
    });
  }

  /**
   * @returns 本机缓存的图片数及总字节数，不含外部文件和副本。
   */
  stats(): ICacheStats {
    const cached = this.items.filter(item => {
      return item.cached;
    });

    return {
      count: cached.length,
      bytes: cached.reduce((sum, item) => {
        return sum + item.size;
      }, 0)
    };
  }

  /**
   * @param id 已保存的历史记录编号。
   * @returns 供主进程定位文件的路径，缓存或失效编号返回空值。
   */
  file(id: string): string | undefined {
    return this.items.find(item => {
      return item.id === id && item.saved;
    })?.path;
  }

  /**
   * @param id 历史记录编号。
   * @returns 经校验的 PNG 和可选的标注副本。
   */
  async read(id: string): Promise<IHistoryData> {
    const item = this.items.find(entry => {
      return entry.id === id;
    });

    if (!item) {
      throw new Error("记录已过期，请重新打开历史。");
    }

    return {
      png: await historyFiles.read(this.dir, item),
      draft: item.draft
    };
  }

  /**
   * 只清理缓存目录下的图片，外部文件只移除引用。
   * @param id 单条编号、全部历史 all 或仅缓存 cache。
   * @returns 清理完成信号。
   */
  async remove(id: string): Promise<void> {
    const removed = new Set(this.items.filter(item => {
      return id === "all" || id === item.id || (id === "cache" && item.cached);
    }));

    let referencesChanged = false;

    for (const item of removed) {
      referencesChanged ||= item.saved;

      if (!item.cached) {
        continue;
      }

      // eslint-disable-next-line no-await-in-loop -- 仅在成功删除后同步移除对应的内存索引。
      await historyFiles.removeCache(this.dir, item.id);
      this.items.splice(this.items.indexOf(item), 1);
    }

    const keep = this.items.filter(item => {
      return !removed.has(item);
    });

    if (referencesChanged) {
      await historyIndex.save(this.dir, keep);
    }

    this.items = keep;
  }

  /**
   * @param png 当前截图成图，副本则传入裁剪后的底图。
   * @param path 已由主进程写入的图片路径，缺省时缓存成图。
   * @param draft 可编辑标注，提供时仅在内存中保留。
   * @returns 是否完成限额清理。写入失败直接抛错，清理失败不影响本次备份。
   */
  async add(png: Uint8Array, path?: string, draft?: string): Promise<boolean> {
    const item = historyFiles.create(png, path, draft);

    if (item.size > limit) {
      throw new Error("副本超过 128 MB，请缩小选区。");
    }

    if (item.saved) {
      this.items = await historyIndex.record(this.dir, this.items, item);

      return true;
    }

    if (item.cached) {
      await historyFiles.write(this.dir, item.id, png);
    }

    this.items.unshift(item);

    try {
      await this.trim(item.cached ? "cached" : "editable");

      return true;
    } catch {

      // 旧文件被占用时保留索引，下次启动或写入时继续清理。
      return false;
    }
  }
}
