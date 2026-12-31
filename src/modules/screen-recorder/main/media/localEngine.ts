import {
  join
} from "node:path";

import type {
  IEngine
} from "../../types";
import findProgram from "./findProgram";
import isLocalResource from "./isLocalResource";
import modelSource from "./modelSource";

/**
 * 兼容旧版设置和开发环境，自动定位本机已有的语音程序及多语言模型。
 * @param root 应用内录屏数据目录。
 * @param saved 旧版用户已确认的本地资源路径。
 * @returns 可用的离线识别程序和模型，缺失的资源对应空字符串。
 */
export default function localEngine(root: string, saved: Partial<IEngine>): IEngine {
  const dev = process.defaultApp || !process.resourcesPath;

  const {
    file
  } = modelSource;

  const cli = isLocalResource(saved.cli, true) ? saved.cli : findProgram("whisper-cli");

  const model = [
    saved.model,
    process.env.DESKHUB_WHISPER_MODEL,
    join(root, file),
    process.resourcesPath && join(process.resourcesPath, "recorder", file),
    dev && join(process.cwd(), "resources", "recorder", `${process.platform}-${process.arch}`, file),
    dev && join(process.cwd(), ".cache", "recorder", file)
  ].find((path): path is string => {
    return isLocalResource(path);
  });

  return {
    cli,
    model: model ?? ""
  };
}
