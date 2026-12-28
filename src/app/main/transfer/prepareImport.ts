import type ISnapshot from "./ISnapshot";
import type IImportPlan from "./IImportPlan";
import type IImportSnapshot from "./IImportSnapshot";
import planImport from "./planImport";
import markdownPaths from "./images/markdownPaths";
import resolveImages from "./images/resolveImages";
import rewriteImages from "./images/rewriteImages";

/**
 * 先规划图片冲突再生成预览，图片缺失也允许勾选原本无文字变化的类别。
 * @param base 本机快照。
 * @param file 已校验的迁移文件。
 * @param name 文件名。
 * @param mac 目标平台是否为 macOS。
 * @param root 本机资源目录。
 * @returns 数据合并计划和待原子写入的图片。
 */
export default async function prepareImport(base: ISnapshot, file: IImportSnapshot, name: string, mac: boolean, root: string): Promise<IImportPlan> {
  const resources = await resolveImages(file.images ?? [], root);

  const incoming = rewriteImages(file, resources.paths);

  const plan = planImport(base, incoming, name, mac);

  for (const item of plan.preview.items) {
    const {
      key
    } = item;

    if (key === "settings" || key === "pets") {
      continue;
    }

    const count = resources.files.filter(image => {
      return image.previous === null && image.keys.includes(key);
    }).length;

    if (count > 0) {
      item.images = count;
    }
  }

  const added = new Set(resources.files.filter(image => {
    return image.previous === null && image.keys.includes("notes");
  }).map(image => {
    return image.path;
  }));

  const notes = incoming.notes ?? [];

  for (const note of notes) {
    if (markdownPaths(note.text).some(path => {
      return added.has(path);
    }) && !plan.changedNotes.includes(note.id)) {
      plan.changedNotes.push(note.id);
    }
  }

  return {
    ...plan,
    images: resources.files
  };
}
