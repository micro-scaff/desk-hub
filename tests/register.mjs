import {
  existsSync
} from "node:fs";
import {
  registerHooks
} from "node:module";

const source = new URL("../src/", import.meta.url);

const framework = new URL("../vendor/cubism/Framework/dist/", import.meta.url);

// 项目源码由 Node 直接读取，含命名空间和枚举的官方框架使用独立编译结果。
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@framework/") || (specifier.startsWith(".") && context.parentURL?.startsWith(framework.href))) {
      const base = specifier.startsWith(".")
        ? new URL(specifier, context.parentURL)
        : new URL(specifier.slice("@framework/".length), framework);

      return {
        url: `${base.href}.js`,
        format: "module",
        shortCircuit: true
      };
    }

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

await import("../src/app/i18/bootstrap.ts");
