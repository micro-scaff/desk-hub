/** 执行 npm run pets:smoke -- [截图目录]，只启动打包后的独立测试页。 */
import electron from "electron";
import {
  build
} from "vite";

import {
  execFileSync
} from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  join,
  resolve
} from "node:path";

const output = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(), "pets-review-"));

const root = resolve(import.meta.dirname, "smoke");

const temp = mkdtempSync(join(tmpdir(), "pets-electron-"));

const profile = join(temp, "profile");

try {
  mkdirSync(profile);
  mkdirSync(output, {
    recursive: true
  });
  await build({
    root,
    configFile: false,
    base: "./",
    publicDir: false,
    cacheDir: join(temp, "cache"),
    resolve: {
      alias: {
        "@": resolve(root, "../../../src")
      }
    },
    esbuild: {
      jsx: "automatic"
    },
    build: {
      target: "chrome108",
      outDir: join(temp, "page"),
      emptyOutDir: false,
      assetsInlineLimit: 0
    }
  });

  const env = {
    ...process.env
  };

  delete env.ELECTRON_RUN_AS_NODE;

  // 在 Node 中导入 electron 得到可执行文件路径，进入 Electron 后才是应用接口。
  if (typeof electron !== "string") {
    throw new TypeError("请使用 Node.js 启动宠物渲染测试");
  }

  execFileSync(electron, [
    `--user-data-dir=${profile}`,
    join(root, "window.ts"),
    join(temp, "page/index.html"),
    output
  ], {
    env,
    timeout: 120_000,
    stdio: "inherit"
  });
} finally {
  rmSync(temp, {
    force: true,
    recursive: true
  });
}
