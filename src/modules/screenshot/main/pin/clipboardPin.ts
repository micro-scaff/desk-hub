import {
  clipboard
} from "electron";

import {
  lstat,
  readFile
} from "node:fs/promises";
import {
  basename,
  isAbsolute
} from "node:path";
import {
  fileURLToPath
} from "node:url";

import type TPinSource from "../../types/TPinSource";
import parsePinColor from "../../utils/pin/parsePinColor";

function filePath(): string | undefined {
  const windows = process.platform === "win32";

  const format = windows ? "FileNameW" : "public.file-url";

  const [
    value
  ] = clipboard.
      readBuffer(format).
      toString(windows ? "utf16le" : "utf8").
      split("\0", 1);

  if (!value) {
    return;
  }

  if (windows) {
    return value;
  }

  const url = new URL(value);

  if (url.protocol === "file:" && !url.hostname) {
    return fileURLToPath(url);
  }
}

/**
 * 读取系统剪贴板中的文件、图像或文本，只有文件格式提供的内容才作为路径解析。
 * @returns 可进一步解析为图片或卡片的贴图来源。
 */
export default async function clipboardPin(): Promise<Exclude<TPinSource, { kind: "clipboard" }>> {
  const path = filePath();

  if (path && isAbsolute(path)) {
    if ((/\.(?:jpe?g|png|webp|gif)$/i).test(path) && !path.startsWith("\\\\") && !path.startsWith("//")) {
      const info = await lstat(path);

      if (info.isFile() && info.size <= 120 * 1024 * 1024) {
        return {
          kind: "image",
          bytes: await readFile(path)
        };
      }
    }

    return {
      kind: "file",
      text: `${basename(path)}\n${path}`
    };
  }

  const image = clipboard.readImage();

  if (!image.isEmpty()) {
    return {
      kind: "image",
      bytes: image.toPNG()
    };
  }

  const text = clipboard.readText();

  if (!text.trim()) {
    throw new Error("请先复制图片、文字或文件。");
  }

  const color = parsePinColor(text);

  if (color) {
    return {
      kind: "color",
      text: color
    };
  }

  if ((/^https:\/\/\S+$/i).test(text.trim())) {
    return {
      kind: "url",
      url: text.trim()
    };
  }

  return {
    kind: "text",
    text
  };
}
