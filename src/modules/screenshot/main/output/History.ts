import type IHistoryData from "@/shared/contracts/capture/IHistoryData";
import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";

import type IHistoryEntry from "./IHistoryEntry";
import historyFiles from "./historyFiles";
import historyIndex from "./historyIndex";

const limit = 128 * 1024 * 1024;

/**
 * 管理本次运行的截图和用户选择保留的历史副本，独立于图片保存目录。
 */
export default class History {
  private readonly dir: string;

  private items: IHistoryEntry[] = [];

  /**
   * 指定管理截图副本的本地目录，历史数据在启动时另行加载。
   * @param dir 截图历史的本机专用目录。
   */
  constructor(dir: string) {
    this.dir = dir;
  }

  /**
   * 启动时加载之前保留的截图，再清理过期记录。
   * @param days 历史保留天数。
   * @returns 加载和清理完成信号。
   */
  async open(days: number): Promise<void> {
    this.items = await historyIndex(this.dir);
    await this.trim(days);
  }

  /**
   * 为历史面板生成不含图片字节和标注内容的摘要。
   * @returns 按时间倒序排列的历史摘要。
   */
  list(): IHistoryItem[] {
    return this.items.map(({
      id, created, width, height, saved, editable
    }) => {
      return {
        id,
        created,
        width,
        height,
        saved,
        editable
      };
    });
  }

  /**
   * 按编号读取仍有效的截图副本并校验图片。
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
   * 删除单张或全部历史，仅操作应用生成的独立副本。
   * @param id 历史记录编号或 all。
   * @returns 清理完成信号。
   */
  async remove(id: string): Promise<void> {
    for (const item of this.items) {
      if (id !== "all" && id !== item.id) {
        continue;
      }

      if (item.saved) {
        // eslint-disable-next-line no-await-in-loop -- 文件删除成功后再同步更新索引。
        await historyFiles.removeCache(this.dir, item.id);
      }

      this.items = this.items.filter(entry => {
        return entry !== item;
      });
    }
  }

  /**
   * 所有历史记录共用数量和容量上限，同时按保留天数过期。
   * @param days 历史保留天数。
   * @returns 清理完成信号。
   */
  async trim(days: number): Promise<void> {
    const cutoff = Date.now() - days * 86_400_000;

    let size = 0;

    let count = 0;

    for (const item of this.items) {
      if (item.created < cutoff || count >= 24 || size + item.size > limit) {
        // eslint-disable-next-line no-await-in-loop -- 顺序删除并同步更新内存中的索引。
        await this.remove(item.id);
      } else {
        count++;
        size += item.size;
      }
    }
  }

  /**
   * 记录成图或可编辑副本，并按保留期限和存储限额清理旧记录。
   * @param png 当前截图成图，副本则传入裁剪后的底图。
   * @param disk 是否在应用退出后保留成图。
   * @param days 历史保留天数。
   * @param draft 可编辑标注，提供时仅在内存中保留。
   * @returns 是否完成限额清理。写入失败直接抛错，清理失败不影响本次备份。
   */
  async add(png: Uint8Array, disk: boolean, days: number, draft?: string): Promise<boolean> {
    const item = historyFiles.create(png, disk, draft);

    if (item.size > limit) {
      throw new Error("副本超过 128 MB，请缩小选区。");
    }

    if (item.saved) {
      await historyFiles.write(this.dir, item.id, png);
    }

    this.items.unshift(item);

    try {
      await this.trim(days);

      return true;
    } catch {

      // 旧文件被占用时保留索引，下次启动或写入时继续清理。
      return false;
    }
  }
}
