/** 组装应用的主进程、预加载、渲染入口和各工具提供的构建插件。 */
import {
  defineConfig,
  externalizeDepsPlugin
} from "electron-vite";
import react from "@vitejs/plugin-react";
import {
  mergeConfig
} from "vite";

import {
  resolve
} from "node:path";
import {
  execFileSync
} from "node:child_process";
import {
  cpSync
} from "node:fs";
import {
  isBuiltin
} from "node:module";

import macNative from "./scripts/mac-native";
import petArt from "./scripts/pets/petArt";
import petMacNative from "./src/modules/pets/scripts/macNative.mts";

// 主进程、预加载和渲染进程共用这份映射，与 tsconfig.json 的 paths 保持一致。
const alias = [
  {
    find: "@",
    replacement: resolve("src")
  }
];

// 开发和打包共用一份离线字体、色彩配置和编解码资源，不从网络加载 PDF 依赖。
const publicDir = resolve("node_modules/.cache/deskhub-renderer-public");

for (const folder of [
  "cmaps",
  "standard_fonts",
  "wasm",
  "iccs"
]) {
  cpSync(resolve("node_modules/pdfjs-dist", folder), resolve(publicDir, "pdfjs", folder), {
    recursive: true
  });
}

// 离线渲染和读码依赖的许可证随应用分发。
cpSync(resolve("node_modules/pixi.js/LICENSE"), resolve(publicDir, "licenses/PixiJS-MIT.txt"));
cpSync(resolve("node_modules/zxing-wasm/LICENSE"), resolve(publicDir, "licenses/zxing-wasm-MIT.txt"));
cpSync(resolve("resources/models/LICENSE-Apache-2.0.txt"), resolve(publicDir, "licenses/zxing-cpp-Apache-2.0.txt"));

const config = defineConfig({
  main: {
    define: {
      WINDOWS_UPDATE_KEY: JSON.stringify(process.env.WINDOWS_UPDATE_PUBLIC_KEY ?? "")
    },
    resolve: {
      alias
    },
    plugins: [
      macNative(),
      petMacNative(),
      {
        name: "windows-snapshot",

        /**
         * 使用当前构建目标选择窗口助手工具集，兼容版省略应用音频助手。
         * @param output 主进程的输出配置。
         * @returns {void} 无返回值。
         */
        writeBundle(output) {
          if (!(process.platform === "win32" && output.dir)) {
            return;
          }

          const win7 = resolve(output.dir) === resolve("dist/win7/main");

          if (!win7) {
            execFileSync(process.execPath, [
              resolve("scripts/build-app-audio.ts"),
              process.arch,
              output.dir
            ], {
              stdio: "inherit"
            });
          }

          execFileSync(process.execPath, [
            resolve("scripts/build-window-snapshot.ts"),
            process.arch,
            output.dir,
            ...win7 ? [
              "--win7"
            ] : []
          ], {
            stdio: "inherit"
          });
        }
      },
      externalizeDepsPlugin({

        // 数据迁移校验会间接引用日历。安装包不单独携带农历库，交给 Vite 编译进代码。
        exclude: [
          "lunar-javascript",
          "i18next",
          "exceljs",
          "fflate",
          "marked"
        ],
        include: [
          "onnxruntime-web"
        ]
      }),
      {
        name: "check-main-dependencies",
        apply: "build",
        generateBundle(_options, bundle) {

          // 除了 Electron 和内置模块，所有平台共同安装的主进程依赖只有 sharp。
          function needsPackage(id: string): boolean {
            return !Object.hasOwn(bundle, id) && !isBuiltin(id) && id !== "electron" && id !== "sharp";
          }

          for (const chunk of Object.values(bundle)) {
            if (chunk.type !== "chunk") {
              continue;
            }

            // Mac、Win7 和常规 Windows 携带的推理库不同，只能按运行环境动态加载。
            const missing = chunk.imports.find(id => {
              return needsPackage(id);
            }) ?? chunk.dynamicImports.find(id => {
              return needsPackage(id) && id !== "onnxruntime-node" && id !== "onnxruntime-web";
            });

            if (missing) {
              throw new Error(`${chunk.fileName} 依赖未随所有安装包提供的模块 ${missing}，请检查主进程打包配置。`);
            }
          }
        }
      }
    ],
    build: {
      rollupOptions: {
        input: {
          index: resolve("src/app/main/index.ts"),
          inference: resolve("src/app/main/inference.ts")
        }
      }
    }
  },
  preload: {
    resolve: {
      alias
    },
    build: {
      rollupOptions: {
        input: {
          index: resolve("src/app/preload/index.ts")
        }
      }
    }
  },
  renderer: {
    root: "src/app/renderer",
    publicDir,
    resolve: {
      alias
    },
    plugins: [
      petArt(),
      react(),
      {
        name: "dev-react-refresh",

        // 仅在开发服务中允许热更新脚本和本地连接，打包时保留原安全策略。
        apply: "serve",
        transformIndexHtml: html => {
          return html.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'; connect-src 'self' ws://localhost:* ws://127.0.0.1:*");
        }
      }
    ],
    server: {
      port: 7167,
      fs: {
        allow: [
          resolve(".")
        ]
      }
    },
    build: {
      rollupOptions: {
        input: resolve("src/app/renderer/index.html")
      }
    }
  }
});

/**
 * 按构建模式配置主进程、预加载脚本和渲染页面，兼容版单独补齐运行时 API。
 */
export default defineConfig(({
  mode
}) => {
  if (mode !== "win7") {
    return config;
  }

  // Electron 22 使用 Node 16 和 Chromium 108。仅在兼容版的三个独立入口补齐新 API。
  const polyfills = {
    name: "win7-polyfills",
    transform(code: string, id: string) {
      if ((/\/src\/app\/(?:main\/(?:index|inference)\.ts|renderer\/index\.tsx)$/).test(id)) {
        return `import "core-js/actual/array/to-reversed";
          import "core-js/actual/array/to-sorted";
          import "core-js/actual/array/to-spliced";
          import "core-js/actual/promise/with-resolvers";
          ${code}`;
      }
    }
  };

  return mergeConfig(config, {
    main: {
      plugins: [
        polyfills
      ],
      build: {
        outDir: resolve("dist/win7/main"),
        target: "node16.17",
        rollupOptions: {
          output: {

            // Electron 22 使用 require。sharp 继承了可枚举属性，不能逐个读取自有属性描述符。
            dynamicImportInCjs: false,
            externalLiveBindings: false
          }
        }
      }
    },
    preload: {
      build: {
        outDir: resolve("dist/win7/preload"),
        target: "node16.17"
      }
    },
    renderer: {
      plugins: [
        polyfills
      ],
      resolve: {
        alias: [
          {
            find: /^pdfjs-dist$/,
            replacement: "pdfjs-dist/legacy/build/pdf.mjs"
          },
          {
            find: "pdfjs-dist/build/pdf.worker.min.mjs?url",
            replacement: `${resolve("scripts/win7/pdf-worker.ts") }?worker&url`
          }
        ]
      },
      worker: {
        format: "es"
      },
      build: {
        outDir: resolve("dist/win7/renderer"),
        target: "chrome108"
      }
    }
  });
});
