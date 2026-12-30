import {
  screen
} from "electron";
import type {
  Rectangle
} from "electron";

import {
  readFile,
  lstat,
  unlink
} from "node:fs/promises";

import {
  clamp
} from "@/shared/utils/geometry";

import type TPinBackground from "../../types/TPinBackground";
import type IPinCard from "../../types/IPinCard";
import type IPinSet from "./IPinSet";
import type IPin from "./IPin";
import type openPin from "./openPin";
import resolvePin from "./resolvePin";

interface IEntry {
  card?: IPinCard;
  image?: string;
  bounds: Rectangle;
  opacity: number;
  pinned: boolean;
  spaces: boolean;
  stretch: boolean;
  background?: TPinBackground;
}

function layout(pin: IPin, entry: IEntry): void {
  const {
    bounds, opacity
  } = entry;

  if (
    [
      bounds.width,
      bounds.height,
      bounds.x,
      bounds.y
    ].some(v => {
      return !Number.isSafeInteger(v);
    }) ||
    !Number.isFinite(opacity)
  ) {
    throw new Error("贴图布局无效。");
  }

  const work = screen.getDisplayMatching(bounds).workArea;

  const width = clamp(bounds.width, 48, Math.min(work.width, 6144));

  const height = clamp(bounds.height, 48, Math.min(work.height, 6144, Math.floor(8_000_000 / width)));

  const x = clamp(bounds.x, work.x, work.x + work.width - width);

  const y = clamp(bounds.y, work.y, work.y + work.height - height);

  pin.win.setBounds({
    x,
    y,
    width,
    height
  });
  pin.scale = Math.min(width / pin.size.width, height / pin.size.height);
  pin.opacity = clamp(opacity, 0.2, 1);
  pin.win.setOpacity(pin.opacity);
  pin.pinned = entry.pinned !== false;
  pin.spaces = entry.spaces !== false;
  pin.stretch = entry.stretch === true;

  if (entry.background && [
    "pass",
    "light",
    "dark",
    "glass"
  ].includes(entry.background)) {
    pin.background = entry.background;
  }
}

/**
 * 删除指定存档或按新分组恢复其中的贴图，失败时回收本次创建的窗口。
 * @param file 已确定的本机存档路径。
 * @param forget 是否仅删除存档。
 * @param name 恢复分组时使用的原名称。
 * @param limit 允许读取的最大字节数。
 * @param set 接收恢复结果的贴图集合。
 * @param open 逐张创建贴图并应用存档布局的异步函数。
 * @returns 存档删除或整组恢复完成的信号。
 */
export default async function restorePins(file: string, forget: boolean, name: string, limit: number, set: IPinSet, open: ReturnType<typeof openPin>): Promise<void> {
  if (forget) {
    await unlink(file);

    return;
  }

  const meta = await lstat(file);

  if (!meta.isFile() || meta.size > limit) {
    throw new Error("贴图存档无效或过大。");
  }

  const entries: IEntry[] = JSON.parse(await readFile(file, "utf8"));

  if (!Array.isArray(entries) || entries.length === 0 || entries.length > 40 || !name || name.length > 40) {
    throw new Error("贴图存档无效。");
  }

  let group = name;

  let n = 1;

  while (set.groups.includes(group)) {
    group = `${name.slice(0, 32)} (${++n})`;
  }

  set.groups.push(group);
  const created: IPin[] = [];

  try {
    for (const entry of entries) {
      const {
        card
      } = entry;

      if (!entry.image && (!card || ![
        "color",
        "text",
        "file"
      ].includes(card.kind))) {
        throw new Error("未知卡片内容。");
      }

      // eslint-disable-next-line unicorn/prefer-uint8array-base64, no-await-in-loop -- 兼容 Electron 22，按顺序解码以限制内存。
      const data = entry.image ? Buffer.from(entry.image, "base64") : card && (await resolvePin(card));

      if (!data) {
        throw new Error("贴图内容无效。");
      }

      // eslint-disable-next-line no-await-in-loop -- 依次等待解码后再启动下一个窗口。
      const item = await open({
        data,
        restore: pin => {
          layout(pin, entry);
          pin.group = group;
        }
      });

      if (item) {
        created.push(item);
      }
    }
  } catch (error) {
    for (const pin of created) {
      if (!pin.win.isDestroyed()) {
        pin.win.destroy();
      }
    }

    set.groups = set.groups.filter(name => {
      return name !== group;
    });

    throw error;
  }
}
