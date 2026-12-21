import {
  constants
} from "node:fs";
import {
  lstat,
  mkdir,
  open,
  unlink
} from "node:fs/promises";
import {
  join
} from "node:path";

import imageFileName from "@/shared/utils/imageFileName";

import isMarkdownImage from "../utils/isMarkdownImage";
import markdownPng from "./markdownPng";

async function directory(path: string, create: boolean): Promise<void> {
  if (create) {
    await mkdir(path, {
      recursive: true,
      mode: 0o700
    });
  }

  const info = await lstat(path);

  if (!info.isDirectory()) {
    throw new Error("图片资源目录无效。");
  }
}

/** 逐级检查，避免跟随被替换为符号链接的资源目录或图片目录。 */
async function checkDirectories(root: string, create: boolean, folder: "images" | "imges" = "images"): Promise<void> {
  await directory(root, create);
  await directory(join(root, folder), create);
}

async function ensureImages(root: string): Promise<string> {
  try {
    await checkDirectories(root, true);

    return join(root, "images");
  } catch (error) {
    throw new Error("无法创建或访问图片目录，请检查目录权限。", {
      cause: error
    });
  }
}

async function writeNew(path: string, png: Buffer): Promise<void> {
  const file = await open(path, "wx", 0o600);

  try {
    try {
      await file.writeFile(png);
    } finally {
      await file.close();
    }
  } catch (error) {
    await unlink(path);

    throw error;
  }
}

async function save(root: string, bytes: Uint8Array): Promise<string> {
  const png = await markdownPng.normalize(bytes);

  const folder = await ensureImages(root);

  const date = new Date();

  try {
    for (let offset = 0; ; offset += 1) {
      const name = imageFileName("png", date, offset);

      try {
        // eslint-disable-next-line no-await-in-loop -- 只在独占写发现重名时才尝试下一秒。
        await writeNew(join(folder, name), png);

        return `images/${name}`;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
          throw error;
        }
      }
    }
  } catch (error) {
    throw new Error("无法保存图片，请检查磁盘空间和目录权限。", {
      cause: error
    });
  }
}

async function read(root: string, path: string): Promise<Uint8Array> {
  if (!isMarkdownImage(path)) {
    throw new Error("图片路径无效。");
  }

  try {
    await checkDirectories(root, false, path.startsWith("imges/") ? "imges" : "images");
    const target = join(root, path);

    const entry = await lstat(target);

    if (!entry.isFile() || entry.nlink !== 1) {
      throw new Error("图片文件无效。");
    }

    const file = await open(target, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);

    try {
      const info = await file.stat();

      if (info.ino !== entry.ino || info.dev !== entry.dev || info.size === 0 || info.size > markdownPng.maxBytes) {
        throw new Error("图片文件异常或过大。");
      }

      const bytes = await file.readFile();

      if (bytes.length !== info.size) {
        throw new Error("图片文件已更改。");
      }

      await markdownPng.verify(bytes);

      return bytes;
    } finally {
      await file.close();
    }
  } catch (error) {
    throw new Error("图片丢失或损坏，请重新插入。", {
      cause: error
    });
  }
}

export default {
  ensureImages,
  save,
  read
};
