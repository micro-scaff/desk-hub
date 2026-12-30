/** 执行 node scripts/pets/smoke.mjs [截图目录]，只启动打包后的独立测试页。 */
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

import prepareCubism from "./cubism.ts";

const output = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(), "pets-review-"));

const root = resolve(import.meta.dirname, "smoke");

const temp = mkdtempSync(join(tmpdir(), "pets-electron-"));

const profile = join(temp, "profile");

const publicDir = join(temp, "public");

try {
  mkdirSync(profile);
  mkdirSync(output, {
    recursive: true
  });
  await build({
    root,
    configFile: false,
    base: "./",
    publicDir,
    cacheDir: join(temp, "cache"),
    resolve: {
      alias: [
        {
          find: "@",
          replacement: resolve(root, "../../../src")
        },
        prepareCubism(publicDir)
      ]
    },
    esbuild: {
      jsx: "automatic"
    },
    build: {
      target: "chrome108",
      outDir: join(temp, "page"),
      assetsInlineLimit: 0
    }
  });

  const env = {
    ...process.env
  };

  delete env.ELECTRON_RUN_AS_NODE;
  execFileSync(electron, [
    `--user-data-dir=${profile}`,
    join(root, "window.mjs"),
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
