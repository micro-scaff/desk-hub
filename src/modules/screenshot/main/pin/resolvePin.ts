import {
  dialog
} from "electron";

import {
  validateImage
} from "@/platform/images";

import type IPinCard from "../../types/IPinCard";
import type TPinSource from "../../types/TPinSource";
import parsePinColor from "../../utils/pin/parsePinColor";
import clipboardPin from "./clipboardPin";
import downloadPin from "./downloadPin";

/**
 * 校验贴图来源，将图片转为 PNG 或整理成文本、文件和颜色卡片。
 * @param input 来自剪贴板、拖放或页面的贴图内容。
 * @returns 卡片或 PNG 字节，用户取消网络图片操作时返回 undefined。
 */
export default async function resolvePin(input: TPinSource): Promise<IPinCard | Uint8Array | undefined> {
  let source = input.kind === "clipboard" ? await clipboardPin() : input;

  if (source.kind === "url") {
    const url = new URL(source.url);

    if (url.protocol !== "https:" || url.username || url.password || url.port || url.href.length > 4096) {
      throw new Error("仅支持 HTTPS 图片直链。");
    }

    const {
      response
    } = await dialog.showMessageBox({
      type: "question",
      title: "网页贴图",
      message: `从 ${url.origin} 下载图片？`,
      detail: `仅下载本次图片，不跟随重定向，最大 20 MB。\n${url.href.slice(0, 320)}`,
      buttons: [
        "取消",
        "下载图片",
        "作为文字贴图"
      ],
      cancelId: 0,
      defaultId: 0
    });

    if (response !== 1 && response !== 2) {
      return;
    }

    if (response === 2) {
      return {
        kind: "text",
        text: url.href
      };
    }

    source = {
      kind: "image",
      bytes: await downloadPin(url)
    };
  }

  if (source.kind === "image") {
    validateImage(source.bytes);
    const {
      default: sharp
    } = await import("sharp");

    const image = sharp(source.bytes, {
      limitInputPixels: 40_000_000
    });

    const metadata = await image.metadata();

    if (![
      "png",
      "jpeg",
      "webp",
      "gif"
    ].includes(metadata.format) || Math.max(metadata.width, metadata.height) > 16_384) {
      throw new Error("请选择 PNG、JPG、WebP 或 GIF 图片，最长边不能超过 16384 像素。");
    }

    return image.rotate().png().toBuffer();
  }

  const {
    text, kind
  } = source;

  if (![
    "color",
    "file",
    "text"
  ].includes(kind) || typeof text !== "string" || !text.trim() || text.length > 20_000) {
    throw new Error("请使用 1 至 20000 字的卡片内容。");
  }

  if (kind === "color") {
    const color = parsePinColor(text);

    if (!color) {
      throw new Error("请输入有效的 HEX 或 RGB 色值。");
    }

    return {
      kind,
      text: color
    };
  }

  return {
    kind,
    text
  };
}
