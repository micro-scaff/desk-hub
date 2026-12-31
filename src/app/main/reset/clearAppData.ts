import {
  lstatSync
} from "node:fs";
import type {
  Stats
} from "node:fs";
import {
  mkdir,
  readdir,
  rename,
  rm
} from "node:fs/promises";
import {
  join
} from "node:path";

import clearRecordings from "@/modules/screen-recorder/main/media/clearRecordings";

import validateRoot from "./validateRoot";

// 只清理应用管理的存档、内部备份和缓存，不递归删除 Electron 配置目录本身。
const entries = new Set([
  "settings.json",
  "onboarding.json",
  "modules",
  "resources",
  "backups",
  "screen-recorder",
  "office-cache",
  "windows-update"
]);

const temporary = /^(?:\.[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.tmp|\.import-[a-zA-Z0-9]{6}|(?:settings|onboarding)\.json\.tmp)$/u;

function stat(path: string): Stats | undefined {
  return lstatSync(path, {
    throwIfNoEntry: false
  });
}

function hasArchive(folder: string): boolean {
  for (const path of [
    folder,
    join(folder, "pets")
  ]) {
    const info = stat(path);

    if (!info) {
      return false;
    }

    if (!info.isDirectory()) {
      throw new Error("宠物存档目录不可用。");
    }
  }

  const archive = stat(join(folder, "pets", "data.json"));

  if (archive && !archive.isFile()) {
    throw new Error("宠物存档不是普通文件。");
  }

  return Boolean(archive);
}

// 保留时不解析、不重写档案。旧位置是唯一副本时先移动，确保清理中断后仍可重试。
async function preservePets(root: string): Promise<boolean> {
  const resources = join(root, "resources");

  if (hasArchive(resources)) {
    return true;
  }

  const modules = join(root, "modules");

  if (!hasArchive(modules)) {
    return false;
  }

  const target = join(resources, "pets");

  await mkdir(target, {
    recursive: true
  });
  await rename(join(modules, "pets", "data.json"), join(target, "data.json"));

  return true;
}

async function remove(path: string): Promise<void> {
  await rm(path, {
    recursive: true,
    force: true,
    maxRetries: 3
  });
}

async function clearExcept(folder: string, keep: string): Promise<void> {
  const names = await readdir(folder);

  for (const name of names) {
    if (name !== keep) {
      // eslint-disable-next-line no-await-in-loop -- 发生错误时先停止清理，防止重试时仍有未完成的删除。
      await remove(join(folder, name));
    }
  }
}

/**
 * 清除应用持久化内容，在删除录屏索引前清理其对应的原始素材。
 * @param root 主进程提供的应用数据目录。
 * @param clearPets 是否连同现有及旧位置的宠物档案一起清除。
 * @returns 所选数据清理完成的任务。
 */
export default async function clearAppData(root: string, clearPets: boolean): Promise<void> {
  validateRoot(root);

  const keep = !clearPets && await preservePets(root);

  await clearRecordings(join(root, "screen-recorder"));

  if (keep) {
    const resources = join(root, "resources");

    await clearExcept(resources, "pets");
    await clearExcept(join(resources, "pets"), "data.json");
  }

  const names = await readdir(root);

  for (const name of names) {
    if ((entries.has(name) || temporary.test(name)) && !(keep && name === "resources")) {
      // eslint-disable-next-line no-await-in-loop -- 逐项清理，重试时跳过已经删除的项目。
      await remove(join(root, name));
    }
  }
}
