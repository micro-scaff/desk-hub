import {
  lstatSync,
  readdirSync,
  unlinkSync
} from "node:fs";
import {
  join
} from "node:path";

/**
 * 清理旧版异常退出遗留的临时截图，跳过链接、子目录和其他文件。
 * @param root 截图模块的本机数据目录。
 * @returns {void} 无返回值。
 */
export default function cleanupLegacyOutbox(root: string): void {
  const directory = join(root, "outbox");

  try {
    if (!lstatSync(directory).isDirectory()) {
      return;
    }

    const files = readdirSync(directory, {
      withFileTypes: true
    });

    for (const file of files) {
      if (!file.isFile() || !(/^DeskHub-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.png$/u).test(file.name)) {
        continue;
      }

      try {
        unlinkSync(join(directory, file.name));
      } catch {

        // 被占用的文件留待下次启动时重试。
      }
    }
  } catch {

    // 新安装没有此目录，清理失败也不影响截图。
  }
}
