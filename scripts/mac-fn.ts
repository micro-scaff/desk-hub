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

/** 开发和正式构建共用 Node-API。Windows 构建无需 Apple SDK。 */
export default function macFn(): Plugin {
  let enabled = false;

  const source = resolve("src/platform/shortcuts/mac-fn.c");

  return {
    name: "mac-fn-shortcuts",
    configResolved(config) {
      enabled = process.platform === "darwin" && config.mode !== "win7";
    },
    buildStart() {
      if (enabled) {
        // eslint-disable-next-line unicorn/no-this-outside-of-class -- Rollup 将插件上下文绑定到 this。
        this.addWatchFile(source);
      }
    },
    writeBundle(output) {
      if (!enabled || !output.dir) {
        return;
      }

      const include = resolve(dirname(process.execPath), "../include/node");

      execFileSync("xcrun", [
        "clang",
        "-std=c11",
        "-O2",
        "-bundle",
        "-undefined",
        "dynamic_lookup",
        "-mmacosx-version-min=12.0",
        "-I",
        include,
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
    }
  };
}
