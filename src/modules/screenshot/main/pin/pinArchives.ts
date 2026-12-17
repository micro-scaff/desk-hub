/* eslint-disable unicorn/prefer-uint8array-base64 -- Electron 22 主进程需使用 Node Buffer。 */
import {
  app
} from "electron";

import {
  randomUUID
} from "node:crypto";
import {
  mkdir,
  readdir,
  rename,
  unlink,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import type TPinManage from "../../types/TPinManage";
import type IPinSet from "./IPinSet";
import type openPin from "./openPin";
import restorePins from "./restorePins";
import pinBounds from "./pinBounds";

const folder = (): string => {
  return join(app.getPath("userData"), "modules", "screenshot", "pin-groups");
};

const limit = 96 * 1024 * 1024;

const allowed = /^(?:(\d{13})_)?[\da-f-]{36}_([\w-]+)\.json$/;

function list(): Promise<Array<{
  id: string;
  name: string;
  saved: number;
}>> {
  return readdir(folder()).
      then(names => {
        return names.
            filter(id => {
              return allowed.test(id);
            }).
            map(id => {
              const match = allowed.exec(id);

              return {
                id,
                name: Buffer.from(match?.[2] ?? "", "base64url").toString(),
                saved: Number(match?.[1] ?? 0)
              };
            }).toSorted((a, b) => {
              return b.saved - a.saved;
            });
      }).
      catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") {
          return [];
        }

        throw new Error("无法读取已保存的贴图组。");
      });
}

/** 仅主动保存时写入成图和卡片，不包含裁剪前的原图或撤销数据。 */
async function run(set: IPinSet, action: TPinManage, open: ReturnType<typeof openPin>): Promise<void> {
  if (action.kind === "archive") {
    const items = [
      ...set.pins.values()
    ].filter(pin => {
      return !pin.loading && pin.group === action.group;
    });

    if (!set.groups.includes(action.group) || items.length === 0 || items.length > 40) {
      throw new Error("一个存档可保存 1 至 40 张贴图。");
    }

    let size = 0;

    const entries = items.map(pin => {
      const {
        opacity, pinned, spaces, background, card, png
      } = pin;

      size += png?.byteLength ?? 0;

      if (size > limit * 0.7) {
        throw new Error("组内图片过大，请分组保存。");
      }

      return {
        opacity,
        pinned,
        spaces,
        background,
        card,
        stretch: pin.thumb?.stretch ?? pin.stretch,
        bounds: pin.thumb?.bounds ?? pinBounds(pin),
        image: png ? Buffer.from(png).toString("base64") : undefined
      };
    });

    const path = join(folder(), `${Date.now()}_${randomUUID()}_${Buffer.from(action.group).toString("base64url")}.json`);

    await mkdir(folder(), {
      recursive: true
    });
    const file = `${path}.tmp`;

    try {
      await writeFile(file, JSON.stringify(entries), {
        mode: 0o600,
        flag: "wx"
      });
      await rename(file, path);
    } catch (error) {
      await unlink(file).catch(() => {
        return undefined;
      });

      throw error;
    }

    return;
  }

  if (!("id" in action) || action.kind === "toggle" || action.kind === "focus") {
    throw new Error("无效的存档操作。");
  }

  const archives = await list();

  const info = archives.find(entry => {
    return entry.id === action.id;
  });

  if (!info) {
    throw new Error("找不到已保存的贴图组。");
  }

  await restorePins(join(folder(), info.id), action.kind === "forget", info.name, limit, set, open);
}

export default {
  list,
  run
};
