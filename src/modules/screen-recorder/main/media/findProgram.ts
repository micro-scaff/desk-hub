import {
  join,
  delimiter
} from "node:path";

import isLocalResource from "./isLocalResource";

/**
 * 查找随包分发或本机安装的媒体工具，忽略搜索路径中的相对路径。
 * @param name 允许的程序名。
 * @returns 存在的绝对路径，找不到时返回空字符串。
 */
export default function findProgram(name: "ffmpeg" | "whisper-cli"): string {
  const executable = process.platform === "win32" ? `${name}.exe` : name;

  const roots = [
    process.resourcesPath && join(process.resourcesPath, "recorder"),
    (process.defaultApp || !process.resourcesPath) && join(process.cwd(), "resources", "recorder", `${process.platform}-${process.arch}`),
    "/opt/homebrew/bin",
    "/usr/local/bin",
    "/usr/bin",
    ...(process.env.PATH ?? "").split(delimiter)
  ];

  const override = name === "ffmpeg" ? process.env.DESKHUB_FFMPEG : process.env.DESKHUB_WHISPER;

  const paths = roots.filter((root): root is string => {
    return Boolean(root);
  }).map(dir => {
    return join(dir, executable);
  });

  if (override) {
    paths.unshift(override);
  }

  return paths.find(path => {
    return isLocalResource(path, true);
  }) ?? "";
}
