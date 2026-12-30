import {
  existsSync
} from "node:fs";
import {
  registerHooks
} from "node:module";

const source = new URL("../src/", import.meta.url);

// 项目源码由 Node 直接读取，第三方包仍使用标准模块解析。
registerHooks({
  resolve(specifier, context, nextResolve) {
    const local = specifier.startsWith(".") && context.parentURL?.startsWith(source.href);

    if (local || specifier.startsWith("@/")) {
      const base = local
        ? new URL(specifier, context.parentURL)
        : new URL(specifier.slice(2), source);

      for (const suffix of [
        ".ts",
        "/index.ts"
      ]) {
        const file = new URL(base.href + suffix);

        if (existsSync(file)) {
          return {
            url: file.href,
            format: "module-typescript",
            shortCircuit: true
          };
        }
      }
    }

    return nextResolve(specifier, context);
  }
});
