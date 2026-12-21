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

/** 只检查本次构建随附的可执行文件，不搜索 PATH、系统应用目录或用户配置。 */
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

findOffice.bundled = (resources: string): string => {
  return join(resources, "office", process.platform === "win32" ? "program/soffice.com" : "LibreOffice.app/Contents/MacOS/soffice");
};

export default findOffice;
