import {
  defineConfig,
  externalizeDepsPlugin
} from "electron-vite";
import react from "@vitejs/plugin-react";

import {
  resolve
} from "node:path";
import {
  cpSync
} from "node:fs";

// 主进程、预加载和渲染进程共用这份映射，与 tsconfig.json 的 paths 保持一致。
const alias = {
  "@": resolve("src")
};

// 开发和打包共用一份离线字体、色彩配置和编解码资源，不从网络加载 PDF 依赖。
const publicDir = resolve("node_modules/.cache/deskhub-public");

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

export default defineConfig({
  main: {
    resolve: {
      alias
    },
    plugins: [
      externalizeDepsPlugin({
        include: [
          "onnxruntime-web"
        ]
      })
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
