import {
  execFile
} from "node:child_process";
import {
  createRequire
} from "node:module";
import {
  join
} from "node:path";
import {
  promisify
} from "node:util";

type TSnapshot = () => Promise<Buffer | undefined>;

const execute = promisify(execFile);

/**
 * 只在本次截图时向系统读取一次窗口编号和边界，按前后顺序返回。
 * @param signal 本次窗口枚举的取消或超时信号。
 * @returns 原生模块返回的定长记录，不支持的平台返回空。
 */
export default async function readWindowBounds(signal: AbortSignal): Promise<Buffer | undefined> {
  signal.throwIfAborted();

  if (process.platform === "darwin") {
    const snapshot = createRequire(__filename)(join(__dirname, "mac-windows.node")) as TSnapshot;

    return snapshot();
  }

  if (process.platform === "win32") {

    // 子进程从实际解包路径启动，避免每次调用都把程序复制到临时目录。
    const directory = __dirname.replace(/([/\\])app\.asar([/\\])/u, "$1app.asar.unpacked$2");

    const result = await execute(join(directory, "window-snapshot.exe"), [], {
      signal,
      windowsHide: true,
      encoding: "buffer",
      maxBuffer: 512 * 40
    });

    return result.stdout;
  }
}
