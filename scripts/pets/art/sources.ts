/** 追踪离线制图依赖，隔离独立模型和无关物种的缓存指纹。 */
import sharp from "sharp";
import {
  version
} from "prettier";

import {
  createHash
} from "node:crypto";
import {
  readFileSync
} from "node:fs";
import {
  registerHooks
} from "node:module";
import {
  relative
} from "node:path";
import {
  fileURLToPath
} from "node:url";

import type catalog from "@/modules/pets/species/catalog";

type TKey = (kind: keyof typeof catalog, definitions: typeof catalog) => string;

/**
 * 将本地模块地址转换为项目相对路径。
 * @param url 文件地址。
 * @returns 统一使用正斜线的路径。
 */
function local(url: string): string {
  return relative(".", fileURLToPath(url)).replaceAll("\\", "/");
}

/**
 * 在加载制图模块前记录 Node 解析出的依赖，只在物种和骨架分发处筛选分支。
 * @returns 按物种、骨架及实际引用的源码内容计算缓存键的函数。
 */
export default function sources(): TKey {
  const graph = new Map<string, Set<string>>();

  const contents = new Map<string, Buffer>();

  registerHooks({
    resolve(specifier, context, nextResolve) {
      const result = nextResolve(specifier, context);

      if (context.parentURL && result.url.startsWith("file:") && result.url.endsWith(".ts")) {
        const parent = local(context.parentURL);

        const imports = graph.get(parent) ?? new Set<string>();

        imports.add(local(result.url));
        graph.set(parent, imports);
      }

      return result;
    }
  });

  return (kind, definitions) => {
    const files = new Set<string>();

    const families = new Set<string>(Object.values(definitions).map(pet => {
      return pet.skeleton;
    }));

    /**
     * 收集参与当前模板绘制的模块，剔除独立模型注册的运行时代码。
     * @param file 待追踪的源码相对路径。
     * @returns {void} 无返回值。
     */
    function visit(file: string): void {

      // 登记或调整其他物种的顺序不影响本物种，只取其定义文件和实际配置。
      if (file === "src/modules/pets/species/catalog.ts") {
        visit(`src/modules/pets/species/${kind}.ts`);

        return;
      }

      if (files.has(file)) {
        return;
      }

      files.add(file);
      const imports = graph.get(file) ?? [];

      for (const dependency of imports) {
        if (file === "scripts/pets/art/illustrate.ts" || file === "src/modules/pets/model/models.ts") {
          const family = (/^(?:scripts\/pets\/art|src\/modules\/pets\/model)\/([^/]+)\//u).exec(dependency)?.[1];

          if (family && families.has(family) && family !== definitions[kind].skeleton) {
            continue;
          }
        }

        // 继续追踪跨骨架复用的部件，例如树栖类会引用小型宠物的腿部。
        visit(dependency);
      }
    }

    visit("scripts/pets/art/generate.ts");
    visit(local(import.meta.url));

    const hash = createHash("sha256").update(JSON.stringify([
      kind,
      definitions[kind],
      sharp.versions,
      version
    ]));

    const sorted = [
      ...files
    ].toSorted((a, b) => {
      return a.localeCompare(b);
    });

    for (const path of sorted) {
      const content = contents.get(path) ?? readFileSync(path);

      contents.set(path, content);
      hash.update(path).update(content);
    }

    return hash.digest("hex");
  };
}
