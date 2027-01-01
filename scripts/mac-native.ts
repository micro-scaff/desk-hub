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

  const pointer = resolve("src/platform/pointer/macRightClick.m");

  const panel = resolve("src/platform/windows/macPanel.m");

  const source = resolve("src/platform/shortcuts/mac-fn.c");

  const capture = resolve("src/modules/screenshot/main/screens/macCapture.m");

  const windows = resolve("src/platform/screens/macWindows.m");

  return {
    name: "mac-native",
    configResolved(config) {
      enabled = process.platform === "darwin" && config.mode !== "win7";
    },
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
        "src/modules/screenshot/main/screens/macFrames.h",
        "src/modules/screenshot/main/screens/macDisplays.h"
      ]) {
        // eslint-disable-next-line unicorn/no-this-outside-of-class -- 原生模块的本地头文件也需要触发重编译。
        this.addWatchFile(resolve(file));
      }

      // eslint-disable-next-line unicorn/no-this-outside-of-class -- 窗口枚举与原生取屏独立加载。
      this.addWatchFile(windows);
      // eslint-disable-next-line unicorn/no-this-outside-of-class -- 右键观察器随主进程重新构建。
      this.addWatchFile(pointer);
      // eslint-disable-next-line unicorn/no-this-outside-of-class -- 同步监听浮层点击保护模块。
      this.addWatchFile(panel);
    },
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
        "-framework",
        "Foundation",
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
        "-fobjc-arc",
        "-framework",
        "AppKit",
        panel,
        "-o",
        resolve(output.dir, "mac-panel.node")
      ], {
        stdio: "inherit"
      });
      execFileSync("xcrun", [
        ...options,
        "-fobjc-arc",
        "-fblocks",
        "-framework",
        "AppKit",
        "-framework",
        "CoreGraphics",
        pointer,
        "-o",
        resolve(output.dir, "mac-right-click.node")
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
