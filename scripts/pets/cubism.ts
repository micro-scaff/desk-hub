import {
  cpSync
} from "node:fs";
import {
  resolve
} from "node:path";

interface IAlias {
  find: string;
  replacement: string;
}

/**
 * 沿用官方 Demo 的框架别名与着色器目录，开发、打包和离线测试共用同一份资源。
 * @param publicDir Vite 公开资源目录。
 * @returns 渲染进程的框架源码别名。
 */
export default function prepareCubism(publicDir: string): IAlias {
  const sdk = resolve("vendor/cubism");

  for (const file of [
    "Core/live2dcubismcore.min.js",
    "Framework/Shaders/WebGL",
    "LICENSE.md",
    "Core/LICENSE.md",
    "Framework/LICENSE.md"
  ]) {
    cpSync(resolve(sdk, file), resolve(publicDir, "cubism", file), {
      recursive: true
    });
  }

  return {
    find: "@framework",
    replacement: resolve(sdk, "Framework/src")
  };
}
