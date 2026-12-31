import {
  chmodSync,
  copyFileSync,
  existsSync
} from "node:fs";
import {
  join,
  resolve
} from "node:path";

import modelSource from "../../src/modules/screen-recorder/main/media/modelSource.ts";
import {
  checkExecutable
} from "../check-win.ts";
import prepareModel from "./prepare-model.ts";

/**
 * 仅为已附带目标架构语音程序的安装包写入离线字幕模型。
 * @param target 录屏资源目录。
 * @param platform 目标系统。
 * @param arch 目标架构。
 * @param win7 是否需要校验 Windows 7 的最低系统版本。
 * @returns 复制并校验完成后结束。
 */
export default async function bundleCaptions(target: string, platform: string, arch: string, win7: boolean): Promise<void> {
  const win = platform === "win32";

  const cli = join(target, win ? "whisper-cli.exe" : "whisper-cli");

  if (!existsSync(cli)) {
    console.warn(`缺少 ${platform}-${arch} 转写程序，当前安装包仅支持手动字幕。执行 node scripts/recorder/prepare-whisper.ts 可准备离线字幕。`);

    return;
  }

  if (win) {
    checkExecutable(cli, arch, win7);
  } else {
    chmodSync(cli, 0o755);
  }

  copyFileSync(await prepareModel(), join(target, modelSource.file));
  copyFileSync(resolve("scripts/recorder/Whisper-model-LICENSE.txt"), join(target, "Whisper-model-LICENSE.txt"));
}
