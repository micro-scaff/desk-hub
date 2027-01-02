/** 在隔离工程分别检查宠物的主进程、预加载和两个渲染入口。 */
import {
  build
} from "vite";

import assert from "node:assert/strict";
import {
  existsSync
} from "node:fs";
import {
  join
} from "node:path";
import {
  pathToFileURL
} from "node:url";

import type artPlugin from "../../src/modules/pets/scripts/artPlugin.mts";
import type macNative from "../../src/modules/pets/scripts/macNative.mts";

/**
 * 保留入口导出，确保打包实际的庭院和桌面组件及其依赖。
 * @param root 临时工程根目录。
 * @param pets 被测宠物模块位置。
 * @returns 两个页面均成功打包后完成。
 */
async function renderer(root: string, pets: string): Promise<void> {
  const plugin = pathToFileURL(join(pets, "scripts/artPlugin.mts"));

  const {
    default: petArt
  }: {default: typeof artPlugin} = await import(plugin.href);

  const result = await build({
    root: pets,
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    cacheDir: join(root, "cache"),
    plugins: [
      petArt()
    ],
    esbuild: {
      jsx: "automatic"
    },
    build: {
      target: "chrome108",
      write: false,
      minify: false,
      assetsInlineLimit: 0,
      rollupOptions: {
        preserveEntrySignatures: "strict",
        input: {
          garden: join(pets, "index.tsx"),
          desktop: join(pets, "desktop/index.tsx")
        }
      }
    }
  });

  assert.ok("output" in result);
  const entries = new Set(result.output.flatMap(chunk => {
    return chunk.type === "chunk" && chunk.isEntry && chunk.exports.includes("default") ? [
      chunk.name
    ] : [];
  }));

  assert.ok(entries.has("desktop") && entries.has("garden"), "缺少庭院或桌面默认导出");
  console.info("庭院和桌面独立构建通过");
}

/**
 * 主进程与预加载分别产出独立的 CommonJS 文件，不将宿主代码打入隔离副本。
 * @param pets 临时目录中的宠物源码。
 * @param outDir 临时编译目录。
 * @param main 为真时验证主进程及原生扩展，否则验证预加载。
 * @returns 构建成功且保留预期入口导出后完成。
 */
async function electron(pets: string, outDir: string, main: boolean): Promise<void> {
  const plugin = pathToFileURL(join(pets, "scripts/macNative.mts"));

  const {
    default: native
  }: {default: typeof macNative} = await import(plugin.href);

  const result = await build({
    root: pets,
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    plugins: main ? [
      native()
    ] : [],
    build: {
      ssr: join(pets, main ? "main/index.ts" : "preload.ts"),
      outDir,
      emptyOutDir: false,
      rollupOptions: {
        external: [
          "electron"
        ],
        output: {
          format: "cjs",
          inlineDynamicImports: true,
          entryFileNames: main ? "main.cjs" : "preload.cjs"
        }
      }
    }
  });

  assert.ok("output" in result);
  assert.ok(result.output.some(chunk => {
    return chunk.type === "chunk" && chunk.isEntry && chunk.exports.includes(main ? "registerPets" : "pets");
  }), "缺少宠物进程入口导出");

  if (main && process.platform === "darwin") {
    assert.ok(existsSync(join(outDir, "mac-panel.node")));
    assert.ok(existsSync(join(outDir, "mac-right-click.node")));
  }
}

/**
 * 在独立目录构建各进程入口，不继承项目别名或 Vite 配置。
 * @param root 隔离的工程根目录。
 * @param pets 仅含宠物源码和素材的模块目录。
 * @returns 各个入口均验证成功后完成。
 */
export default async function bundle(root: string, pets: string): Promise<void> {
  const outDir = join(root, "electron");

  await electron(pets, outDir, true);
  await electron(pets, outDir, false);
  console.info("主进程和预加载独立构建通过");
  await renderer(root, pets);
}
