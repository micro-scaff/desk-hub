/** 常规安装包封装后只回收两套解包目录，保留安装包和校验文件供后续收集。 */
import {
  resolve
} from "node:path";

import cleanupBuildTemp from "./cleanup-build-temp.ts";

if (import.meta.main) {
  cleanupBuildTemp(resolve("release/windows/win-unpacked"));
  cleanupBuildTemp(resolve("release/windows/win-ia32-unpacked"));
}
