/**
 * 在 macOS 上编译并监听本地窗口、取屏和快捷键扩展。
 */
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

/**
 * 为 macOS 开发和打包流程准备原生扩展，其他平台跳过编译。
 * @returns 负责构建原生模块的 Vite 插件。
 */
export default function macNative(): Plugin {
  let enabled = false;

  const source = resolve("src/platform/shortcuts/mac-fn.c");

  const capture = resolve("src/modules/screenshot/main/screens/macCapture.m");

  const windows = resolve("src/platform/screens/macWindows.m");

  return {
    name: "mac-native",
    configResolved(config) {
      enabled = process.platform === "darwin" && config.mode !== "win7";
    },

    /**
     * 监听原生源文件及其头文件，变更后重新编译对应的桌面扩展。
     * @returns {void} 无返回值。
     */
    buildStart() {
      if (!enabled) {
        return;
      }

      // eslint-disable-next-line unicorn/no-this-outside-of-class -- Rollup 将插件上下文绑定到 this。
      this.addWatchFile(source);
      // eslint-disable-next-line unicorn/no-this-outside-of-class -- 同步监听原生取屏模块。
      this.addWatchFile(capture);

      for (const file of [
        "src/platform/shortcuts/mac-fn-timing.h",
        "src/platform/screens/macShareable.h",
        "src/modules/screenshot/main/screens/macFrames.h",
        "src/modules/screenshot/main/screens/macDisplays.h"
      ]) {
        // eslint-disable-next-line unicorn/no-this-outside-of-class -- 原生模块的本地头文件也需要触发重编译。
        this.addWatchFile(resolve(file));
      }

      // eslint-disable-next-line unicorn/no-this-outside-of-class -- 窗口枚举与原生取屏独立加载。
      this.addWatchFile(windows);
    },

    /**
     * 将本地扩展写入主进程构建目录，弱链接可选的屏幕采集能力。
     * @param output 当前构建的输出配置。
     * @returns {void} 无返回值。
     */
    writeBundle(output) {
      if (!enabled || !output.dir) {
        return;
      }

      execFileSync("xcrun", [
        "clang",
        "-O2",
        "-fobjc-arc",
        "-fblocks",
        "-mmacosx-version-min=13.0",
        "-framework",
        "Foundation",
        "-framework",
        "CoreMedia",
        "-framework",
        "ScreenCaptureKit",
        resolve("src/modules/screen-recorder/main/macAudio.m"),
        "-o",
        resolve(output.dir, "app-audio")
      ], {
        stdio: "inherit"
      });

      const include = resolve(dirname(process.execPath), "../include/node");

      const options = [
        "clang",
        "-O2",
        "-bundle",
        "-undefined",
        "dynamic_lookup",
        "-mmacosx-version-min=12.0",
        "-I",
        include
      ];

      execFileSync("xcrun", [
        ...options,
        "-fobjc-arc",
        "-framework",
        "AppKit",
        "-framework",
        "CoreGraphics",
        resolve("src/modules/screen-recorder/main/macSignals.m"),
        "-o",
        resolve(output.dir, "record-signals.node")
      ], {
        stdio: "inherit"
      });
      execFileSync("xcrun", [
        ...options,
        "-fobjc-arc",
        "-fblocks",
        "-framework",
        "Foundation",
        "-weak_framework",
        "ScreenCaptureKit",
        "-framework",
        "CoreGraphics",
        windows,
        "-o",
        resolve(output.dir, "mac-windows.node")
      ], {
        stdio: "inherit"
      });
      execFileSync("xcrun", [
        ...options,
        "-std=c11",
        "-framework",
        "Carbon",
        "-framework",
        "ApplicationServices",
        source,
        "-o",
        resolve(output.dir, "mac-fn.node")
      ], {
        stdio: "inherit"
      });
      execFileSync("xcrun", [
        ...options,
        "-fobjc-arc",
        "-fblocks",
        "-framework",
        "Foundation",
        "-weak_framework",
        "ScreenCaptureKit",
        "-framework",
        "CoreMedia",
        "-framework",
        "CoreVideo",
        "-framework",
        "CoreGraphics",
        capture,
        "-o",
        resolve(output.dir, "mac-capture.node")
      ], {
        stdio: "inherit"
      });
    }
  };
}
