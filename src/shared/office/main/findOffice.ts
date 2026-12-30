import {
  constants
} from "node:fs";
import {
  access,
  stat
} from "node:fs/promises";
import {
  join
} from "node:path";

/**
 * 检查应用资源目录中随包提供的 LibreOffice 可执行文件。
 * @param resources 当前构建的资源根目录。
 * @returns 可执行文件的路径，文件缺失或不可执行时返回未定义。
 */
async function findOffice(resources: string): Promise<string | undefined> {
  const engine = findOffice.bundled(resources);

  try {
    await access(engine, constants.X_OK);

    const info = await stat(engine);

    return info.isFile() ? engine : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 按当前平台拼出随包提供的排版引擎路径。
 * @param resources 应用资源根目录。
 * @returns 内置 LibreOffice 的预期入口路径，不检查文件是否存在。
 */
findOffice.bundled = (resources: string): string => {
  return join(resources, "office", process.platform === "win32" ? "program/soffice.com" : "LibreOffice.app/Contents/MacOS/soffice");
};

export default findOffice;
