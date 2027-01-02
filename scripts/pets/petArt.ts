/** 在 Vite 打包和物种原稿热更新前检查离线资源。 */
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
 * @param id 可选的物种标识，开发时只重建本次改动的物种。
 * @returns {void} 无返回值。
 */
function prepare(id?: string): void {

  // 独立进程每次重新加载制图和模型源码，避免开发服务器沿用旧模块。
  execFileSync(process.execPath, [
    "--import",
    "./tests/register.mjs",
    "scripts/pets/art/generate.ts",
    ...id ? [
      id
    ] : []
  ], {
    stdio: "inherit"
  });
}

/**
 * 在 Vite 扫描离线资源之前补齐缓存，开发时同步更新制图依赖。
 * @returns 渲染进程与宠物冒烟测试复用的插件。
 */
export default function petArt(): Plugin {
  const root = resolve("src/modules/pets/model").replaceAll("\\", "/");

  return {
    name: "pet-art",
    buildStart() {
      prepare();
    },
    configureServer(server) {
      server.watcher.add(root);
    },
    handleHotUpdate({
      file
    }) {
      if (!file.startsWith(`${root}/`)) {
        return;
      }

      const source = file.slice(root.length + 1);

      const changed = (/^([a-z-]+)\/(?:art\/(?:(?:actions|roll)\.png|layers\.svg|(?:landmarks|props|materials|rollCuts)\.json)|assets\/[a-z]+\/original\/source\.png|motion\/illustrate\.ts|stages\.ts|definition\.ts)$/u).exec(source);

      if (changed) {
        prepare(changed[1]);
      }
    }
  };
}
