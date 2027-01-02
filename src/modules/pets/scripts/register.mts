/** 为制图进程解析宠物模块内省略扩展名的相对导入，外部依赖交给 Node。 */
import {
  existsSync
} from "node:fs";
import {
  registerHooks
} from "node:module";

const root = new URL("../", import.meta.url);

registerHooks({

  /**
   * 按普通 TypeScript 文件和目录入口的顺序查找本地模块。
   * @param specifier 当前请求的模块路径。
   * @param context 含发起导入的文件地址。
   * @param nextResolve Node 的后续解析方法。
   * @returns 匹配的 TypeScript 文件或后续解析结果。
   */
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && context.parentURL?.startsWith(root.href)) {
      const target = new URL(specifier, context.parentURL);

      if (target.href.startsWith(root.href)) {
        for (const suffix of [
          ".ts",
          "/index.ts"
        ]) {
          const file = new URL(target.href + suffix);

          if (existsSync(file)) {
            return {
              url: file.href,
              format: "module-typescript",
              shortCircuit: true
            };
          }
        }
      }
    }

    return nextResolve(specifier, context);
  }
});
