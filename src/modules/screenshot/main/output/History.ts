import {
  randomUUID
} from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  unlink,
  writeFile,
  stat
} from "node:fs/promises";
import {
  join
} from "node:path";

import type IHistoryData from "@/shared/contracts/capture/IHistoryData";
import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";

import pngSize from "./pngSize";

interface IEntry extends IHistoryItem {
  size: number;
  png?: Uint8Array;
  draft?: string;
}

const limit = 128 * 1024 * 1024;

const pattern = /^(\d{13})-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}-(\d{1,5})x(\d{1,5})\.png$/;

/** 只操作本组件创建的文件。可编辑副本一直保留在内存中。 */
export default class History {
  private readonly dir: string;

  private items: IEntry[] = [];

  constructor(dir: string) {
    this.dir = dir;
  }

  async open(days: number): Promise<void> {
    const files = await readdir(this.dir, {
      withFileTypes: true
    }).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") {
        return [];
      }

      throw error;
    });

    for (const file of files) {
      const match = pattern.exec(file.name);

      if (!file.isFile() || !match) {
        continue;
      }

      const [
        , time,
        w,
        h
      ] = match;

      const {
        size
        // eslint-disable-next-line no-await-in-loop -- 限制启动时同时打开的文件数。
      } = await stat(join(this.dir, file.name));

      this.items.push({
        id: file.name,
        created: Number(time),
        width: Number(w),
        height: Number(h),
        size,
        saved: true,
        editable: false
      });
    }

    this.items.sort((a, b) => {
      return b.created - a.created;
    });
    await this.trim(days);
  }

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

  async read(id: string): Promise<IHistoryData> {
    const item = this.items.find(entry => {
      return entry.id === id;
    });

    if (!item) {
      throw new Error("记录已过期，请重新打开历史。");
    }

    const png = item.png ?? (await readFile(join(this.dir, item.id)));

    pngSize(png);

    return {
      png,
      draft: item.draft
    };
  }

  async remove(id: string): Promise<void> {
    for (const item of this.items) {
      if (id !== "all" && id !== item.id) {
        continue;
      }

      if (item.saved) {
        // eslint-disable-next-line no-await-in-loop -- 顺序删除并同步更新内存中的索引。
        await unlink(join(this.dir, item.id)).catch((error: NodeJS.ErrnoException) => {
          if (error.code !== "ENOENT") {
            throw error;
          }
        });
      }

      this.items = this.items.filter(entry => {
        return entry !== item;
      });
    }
  }

  async trim(days: number): Promise<void> {
    let size = 0;

    let count = 0;

    for (const item of this.items) {
      if (item.created < Date.now() - days * 86_400_000 || count >= 24 || size + item.size > limit) {
        // eslint-disable-next-line no-await-in-loop -- 顺序删除并同步更新内存中的索引。
        await this.remove(item.id);
      } else {
        count++;
        size += item.size;
      }
    }
  }

  async add(png: Uint8Array, disk: boolean, days: number, draft?: string): Promise<void> {
    const {
      width, height
    } = pngSize(png);

    const created = Date.now();

    const id = `${created}-${randomUUID()}-${width}x${height}.png`;

    const size = png.byteLength + (draft?.length ?? 0) * 2;

    if (size > limit) {
      throw new Error("副本超过 128 MB，请缩小选区。");
    }

    const saved = disk && !draft;

    if (saved) {
      await mkdir(this.dir, {
        recursive: true
      });
      await writeFile(join(this.dir, id), png, {
        flag: "wx",
        mode: 0o600
      });
    }

    this.items.unshift({
      id,
      created,
      width,
      height,
      saved,
      size,
      editable: Boolean(draft),
      draft,
      png: saved ? undefined : png
    });
    await this.trim(days);
  }
}
