/** 在 Vite 打包和模板热更新前检查离线资源。 */
import type {
  Plugin
} from "vite";

import {
  execFileSync
} from "node:child_process";
import {
  resolve
} from "node:path";

/**
 * 让制图入口根据物种定义复用已提交的图集或生成缺失资源。
 * @returns {void} 无返回值。
 */
function prepare(): void {

  // 独立进程每次重新加载制图和模型源码，避免开发服务器沿用旧模块。
  execFileSync(process.execPath, [
    "--import",
    "./tests/register.mjs",
    "scripts/pets/art/generate.ts"
  ], {
    stdio: "inherit"
  });
}

/**
 * 在 Vite 扫描离线资源之前补齐缓存，开发时同步更新制图依赖。
 * @returns 渲染进程与宠物冒烟测试复用的插件。
 */
export default function petArt(): Plugin {
  const sources = [
    "scripts/pets/art",
    "src/modules/pets/species",
    "src/modules/pets/model",
    "src/modules/pets/animation",
    "src/shared/avatar",
    "src/shared/avatar2d/mesh"
  ].map(dir => {
    return `${resolve(dir).replaceAll("\\", "/")}/`;
  });

  return {
    name: "pet-art",
    buildStart: prepare,
    configureServer(server) {
      server.watcher.add(sources);
    },
    handleHotUpdate({
      file
    }) {
      if (file.endsWith(".ts") && sources.some(dir => {
        return file.startsWith(dir);
      })) {
        prepare();
      }
    }
  };
}
