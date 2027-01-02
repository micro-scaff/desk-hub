/** 按用户的重置选项清理受管数据，保留宠物时原位留下各版本的档案。 */
import {
  readdir,
  rm
} from "node:fs/promises";
import {
  join
} from "node:path";

import clearRecordings from "@/modules/screen-recorder/main/media/clearRecordings";

import petArchives from "./petArchives";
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

/**
 * 仅删除应用管理且没有被保留的路径。
 * @param path 要清理的文件或目录。
 * @returns 完成清理的任务。
 */
async function remove(path: string): Promise<void> {
  await rm(path, {
    recursive: true,
    force: true,
    maxRetries: 3
  });
}

/**
 * 只进入具有保留档案的子目录，其余同级项目按原规则清除。
 * @param folder 存在保留档案的目录。
 * @param keep 要保留的目录和文件的完整路径。
 * @returns 目录清理完成的任务。
 */
async function clearExcept(folder: string, keep: ReadonlySet<string>): Promise<void> {
  const children = await readdir(folder, {
    withFileTypes: true
  });

  for (const child of children) {
    const path = join(folder, child.name);

    if (!keep.has(path)) {
      // eslint-disable-next-line no-await-in-loop -- 发生错误时先停止清理。
      await remove(path);
    } else if (child.isDirectory()) {
      // eslint-disable-next-line no-await-in-loop -- 逐层处理保留目录中的其他内容。
      await clearExcept(path, keep);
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

  const keep = clearPets ? new Set<string>() : petArchives(root);

  await clearRecordings(join(root, "screen-recorder"));

  const names = await readdir(root);

  for (const name of names) {
    const path = join(root, name);

    if (keep.has(path)) {
      // eslint-disable-next-line no-await-in-loop -- 仅处理保留路径以外的文件。
      await clearExcept(path, keep);
    } else if (entries.has(name) || temporary.test(name)) {
      // eslint-disable-next-line no-await-in-loop -- 逐项清理，重试时跳过已经删除的项目。
      await remove(path);
    }
  }
}
