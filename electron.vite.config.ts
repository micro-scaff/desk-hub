import {
  defineConfig,
  externalizeDepsPlugin
} from "electron-vite";
import react from "@vitejs/plugin-react";

import {
  resolve
} from "node:path";

// 主进程、预加载和渲染进程共用这份映射，与 tsconfig.json 的 paths 保持一致。
const alias = {
  "@": resolve("src")
};

export default defineConfig({
  main: {
    resolve: {
      alias
    },
    plugins: [
      externalizeDepsPlugin()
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
