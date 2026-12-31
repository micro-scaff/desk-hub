import {
  existsSync
} from "node:fs";
import {
  release
} from "node:os";
import {
  join
} from "node:path";

/**
 * 根据系统内核版本和原生助手的实际安装状态检测应用音频能力。
 * @returns 可用的应用音频助手路径，不支持时返回空字符串。
 */
export default function appAudioPath(): string {
  const version = release().split(".").map(Number);

  const mac = process.platform === "darwin" && version[0] >= 22;

  const win = process.platform === "win32" && version[2] >= 20_348;

  if (!mac && !win) {
    return "";
  }

  const root = __dirname.replace(/([/\\])app\.asar([/\\])/u, "$1app.asar.unpacked$2");

  const path = join(root, mac ? "app-audio" : "app-audio.exe");

  return existsSync(path) ? path : "";
}
