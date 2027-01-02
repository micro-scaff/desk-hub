/** 在 Vite 收集图集前检查资源，开发时根据原稿变更选择需要重建的物种。 */
import type {
  Plugin
} from "vite";

import {
  execFileSync
} from "node:child_process";
import {
  fileURLToPath
} from "node:url";

// Vite 打包配置时保留源文件的 import.meta.url，配置缓存与工作目录均不影响资源定位。
const root = fileURLToPath(new URL("../model", import.meta.url)).replaceAll("\\", "/");

const command = fileURLToPath(new URL("generate.ts", import.meta.url));

/**
 * 启动独立制图进程，避免开发服务器沿用旧的模型源码。
 * @param id 指定物种 ID，省略时只补齐缺失资源。
 * @returns {void} 无返回值。
 */
function generate(id?: string): void {
  execFileSync(process.execPath, id ? [
    command,
    id
  ] : [
    command
  ], {
    stdio: "inherit"
  });
}

/**
 * 监听物种目录中的制图输入，忽略生成物，避免触发循环重建。
 * @param prepare 不传 ID 时补齐缺失资源，传入 ID 时重建对应物种。
 * @returns 负责宠物离线资源的 Vite 插件。
 */
export default function artPlugin(prepare = generate): Plugin {
  return {
    name: "pet-art",

    /**
     * 资源收集前补齐缺少的图集。
     * @returns {void} 无返回值。
     */
    buildStart() {
      prepare();
    },

    /**
     * 注册未被渲染入口直接引用的制图原稿目录。
     * @param server Vite 开发服务器。
     * @returns {void} 无返回值。
     */
    configureServer(server) {
      server.watcher.add(root);
    },

    /**
     * 根据变更的输入文件重建所属物种。
     * @param context 包含变更文件绝对路径的更新上下文。
     * @returns {void} 无返回值。
     */
    handleHotUpdate(context) {
      const file = context.file.replaceAll("\\", "/");

      if (!file.startsWith(`${root}/`)) {
        return;
      }

      const source = file.slice(root.length + 1);

      const changed = (/^([a-z-]+)\/(?:art\/(?:(?:actions|locomotion|roll)\.png|layers\.svg|(?:landmarks|props|materials|rollCuts)\.json)|assets\/[a-z]+\/original\/source\.png|motion\/illustrate\.ts|stages\.ts|definition\.ts)$/u).exec(source);

      if (changed) {
        prepare(changed[1]);
      }
    }
  };
}
