/** 为宠物主进程编译 macOS 非激活面板和右键观察器。 */
import type {
  Plugin
} from "vite";

import {
  execFileSync
} from "node:child_process";
import {
  dirname,
  resolve
} from "node:path";
import {
  fileURLToPath
} from "node:url";

const extensions = [
  {
    source: fileURLToPath(new URL("../platform/windows/macPanel.m", import.meta.url)),
    binary: "mac-panel.node",
    flags: []
  },
  {
    source: fileURLToPath(new URL("../platform/pointer/macRightClick.m", import.meta.url)),
    binary: "mac-right-click.node",
    flags: [
      "-fblocks",
      "-framework",
      "CoreGraphics"
    ]
  }
];

/**
 * 作为主进程 Vite 插件使用，扩展输出在主进程入口旁边。
 * @returns 仅在 macOS 本机构建时生效的插件。
 */
export default function petMacNative(): Plugin {
  return {
    name: "pet-mac-native",

    /**
     * 在跨平台构建时排除本机扩展。
     * @param _config 主进程打包配置。
     * @param env 当前构建环境。
     * @returns 是否参与本次构建。
     */
    apply(_config, env) {
      return process.platform === "darwin" && env.mode !== "win7";
    },

    /**
     * 将两份原生源文件加入开发监听。
     * @returns {void} 无返回值。
     */
    buildStart() {
      for (const extension of extensions) {
        // eslint-disable-next-line unicorn/no-this-outside-of-class -- Rollup 通过 this 提供监听接口。
        this.addWatchFile(extension.source);
      }
    },

    /**
     * 按当前 Node 的头文件编译两个独立扩展。
     * @param output 主进程输出配置。
     * @returns {void} 无返回值。
     */
    writeBundle(output) {
      if (!output.dir) {
        return;
      }

      for (const extension of extensions) {
        execFileSync("xcrun", [
          "clang",
          "-O2",
          "-bundle",
          "-undefined",
          "dynamic_lookup",
          "-mmacosx-version-min=12.0",
          "-I",
          resolve(dirname(process.execPath), "../include/node"),
          "-fobjc-arc",
          "-framework",
          "AppKit",
          ...extension.flags,
          extension.source,
          "-o",
          resolve(output.dir, extension.binary)
        ], {
          stdio: "inherit"
        });
      }
    }
  };
}
