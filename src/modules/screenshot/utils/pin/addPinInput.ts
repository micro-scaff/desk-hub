import type {
  DragEvent,
  ClipboardEvent as ReactClipboardEvent
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import parsePinColor from "./parsePinColor";

/**
 * 从拖放或粘贴事件添加贴图，优先使用已有文件字节，网页地址交主进程确认。
 * @param event 提供文件、图像或文字的拖放或剪贴板事件。
 * @param notice 向用户报告导入结果或问题的回调。
 * @returns 事件内容处理完成的信号。
 */
export default async function addPinInput(event: DragEvent | ReactClipboardEvent | ClipboardEvent, notice: (message: string) => void): Promise<void> {
  if (event.target instanceof Element && event.target.closest("textarea,input")) {
    return;
  }

  event.stopPropagation();
  event.preventDefault();
  const data = "dataTransfer" in event ? event.dataTransfer : event.clipboardData;

  if (!data) {
    notice("无法读取拖放或粘贴内容。");

    return;
  }

  const file = data.files.item(0);

  const {
    pin
  } = window.deskHub;

  try {
    if (file) {
      if (file.type.startsWith("image/")) {
        if (file.size > 120 * 1024 * 1024) {
          throw new Error("图片不能超过 120 MB。");
        }

        await pin.add({
          kind: "image",
          bytes: new Uint8Array(await file.arrayBuffer())
        });
      } else {
        await pin.add({
          kind: "file",
          text: `${file.name} · ${Math.ceil(file.size / 1024)} KB`
        });
      }

      return;
    }

    const markup = data.getData("text/html");

    const template = document.createElement("template");

    template.innerHTML = markup;
    const image = template.content.querySelector("img")?.getAttribute("src");

    const text =
      image ||
      data.
          getData("text/uri-list").
          split("\n").
          find(line => {
            return line && !line.startsWith("#");
          }) ||
      data.getData("text/plain");

    const url = text.trim();

    if ((/^https?:\/\/\S+$/i).test(url)) {
      await pin.add({
        kind: "url",
        url
      });

      return;
    }

    if ((/^data:image\/(?:png|webp|jpeg|gif);base64,/i).test(url) && url.length < 28_000_000) {
      const payload = url.slice(url.indexOf(",") + 1);

      // eslint-disable-next-line unicorn/prefer-uint8array-base64 -- Chromium 108 只支持 atob。
      const bytes = Uint8Array.from(atob(payload), c => {
        return c.codePointAt(0) ?? 0;
      });

      await pin.add({
        kind: "image",
        bytes
      });

      return;
    }

    if (!url || image || (/^(?:blob|data|file):/i).test(url)) {

      // 拖放与剪贴板无关。只有系统粘贴事件才可尝试读取系统专用文件格式。
      if (event.type !== "paste" || !event.isTrusted) {
        throw new Error("无法读取该内容，请直接拖入图片文件或复制后粘贴。");
      }

      await pin.add({
        kind: "clipboard"
      });

      return;
    }

    const color = parsePinColor(text);

    await pin.add(color
      ? {
        kind: "color",
        text: color
      }
      : {
        kind: "text",
        text
      });
  } catch (error) {
    notice(describeError(error));
  }
}
