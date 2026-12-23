import {
  spawn
} from "node:child_process";
import {
  win32
} from "node:path";

/**
 * 将已校验的 Windows 安装包交给独立的 NSIS 进程。
 * @param installer 安装包的绝对路径。
 * @returns 创建进程后完成，调用方此时应退出应用以释放文件。启动失败时拒绝。
 */
export default async function launchInstaller(installer: string): Promise<void> {
  if (!win32.isAbsolute(installer) || win32.extname(installer).toLowerCase() !== ".exe") {
    throw new Error("安装包路径无效。");
  }

  // NSIS 从注册表继承安装目录和范围，按需请求 UAC。更新模式会等待旧进程退出。
  const child = spawn(installer, [
    "/S",
    "--updated",
    "--force-run"
  ], {
    cwd: win32.dirname(installer),
    detached: true,
    shell: false,
    stdio: "ignore"
  });

  await new Promise<void>((resolve, reject) => {
    child.once("error", reject);
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
}
