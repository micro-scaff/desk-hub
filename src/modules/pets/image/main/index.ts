import {
  randomBytes
} from "node:crypto";
import {
  mkdir,
  readFile,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import valid from "../config/valid";
import prepare from "./prepare";

interface IImages {
  stage: (bytes: Uint8Array) => Promise<string>;
  clear: (id?: string) => void;
  read: (id: string, still: boolean) => Promise<Uint8Array>;
  commit: (parameters: unknown) => Promise<void>;
}

/**
 * 草稿仅在内存暂存，按随机标识持久化；禁止将用户输入直接当成路径。
 * @param root 返回当前设备的宠物资源目录。
 * @returns 上传、播放、取消和提交方法。
 */
export default function createImages(root: () => string): IImages {
  const drafts = new Map<string, Record<string, Uint8Array>>();

  return {
    stage: async (bytes: Uint8Array): Promise<string> => {
      const files = await prepare(bytes);

      const size = [
        ...drafts.values(),
        files
      ].flatMap(item => {
        return Object.values(item);
      }).reduce((sum, file) => {
        return sum + file.byteLength;
      }, 0);

      if (size > 96 * 1024 ** 2) {
        throw new Error("预览文件过多，请先保存本次修改");
      }

      const id = randomBytes(16).toString("hex");

      drafts.set(id, files);

      return id;
    },
    clear: (id?: string): void => {
      if (id) {
        drafts.delete(id);
      } else {
        drafts.clear();
      }
    },
    read: async (id: string, still: boolean): Promise<Uint8Array> => {
      if (typeof id !== "string" || !(/^[a-f0-9]{32}$/u).test(id)) {
        throw new Error("无效的图片标识");
      }

      const draft = drafts.get(id);

      if (draft) {
        return (!still && draft["motion.webp"]) || draft["poster.webp"];
      }

      const dir = join(root(), "image", id);

      if (!still) {
        try {
          return await readFile(join(dir, "motion.webp"));
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
            throw error;
          }
        }
      }

      return readFile(join(dir, "poster.webp"));
    },
    commit: async (parameters: unknown): Promise<void> => {
      if (!valid(parameters)) {
        throw new Error("图片配置有误");
      }

      await Promise.all(Object.values(parameters.slots).map(async ({
        id
      }) => {
        const draft = drafts.get(id);

        if (!draft) {
          return;
        }

        const dir = join(root(), "image", id);

        await mkdir(dir, {
          recursive: true
        });

        await Promise.all(Object.entries(draft).map(([
          name,
          bytes
        ]) => {
          return writeFile(join(dir, name), bytes);
        }));

        drafts.delete(id);
      }));
    }
  };
}
