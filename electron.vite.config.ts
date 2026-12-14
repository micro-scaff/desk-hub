import {
  defineConfig,
  externalizeDepsPlugin
} from "electron-vite";
import react from "@vitejs/plugin-react";

import {
  resolve
} from "node:path";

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
