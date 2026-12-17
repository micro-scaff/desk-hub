import {
  randomUUID
} from "node:crypto";
import {
  mkdirSync,
  readdirSync,
  unlinkSync
} from "node:fs";
import {
  join
} from "node:path";

const pending = new Set<string>();

const storage = {
  directory: ""
};

function remove(path: string): void {
  try {
    unlinkSync(path);
    pending.delete(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      pending.delete(path);
    }

    // 接收程序可能仍在读取，退出或下次启动时重试。
  }
}

/** 只回收专属目录内本应用命名的临时文件。不递归删除目录或跟随链接。 */
const sharedImages = {
  open(root: string): void {
    storage.directory = join(root, "outbox");

    try {
      const files = readdirSync(storage.directory, {
        withFileTypes: true
      });

      for (const file of files) {
        if (!(file.isFile() && (/^DeskHub-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.png$/).test(file.name))) {
          continue;
        }

        const path = join(storage.directory, file.name);

        pending.add(path);
        remove(path);
      }
    } catch {

      // 首次启动时没有此目录。
    }
  },
  allocate(): string {
    mkdirSync(storage.directory, {
      recursive: true,
      mode: 0o700
    });
    const path = join(storage.directory, `DeskHub-${randomUUID()}.png`);

    pending.add(path);

    return path;
  },
  remove,
  clear(): void {
    for (const file of pending) {
      remove(file);
    }
  }
};

export default sharedImages;
