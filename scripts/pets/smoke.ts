/**
 * 执行 npm run pets:smoke -- [截图目录]，默认逐组检查所有宠物，PETS_PAIR 可指定从零开始的组号。
 */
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

import kinds from "@/modules/pets/species/kinds";

import petArt from "./petArt.ts";

const selected = process.env.PETS_PAIR;

const count = Math.ceil(kinds.length / 2);

if (selected !== undefined && (!(/^\d+$/u).test(selected) || Number(selected) >= count)) {
  throw new RangeError(`PETS_PAIR 必须为 0 至 ${count - 1} 的组号`);
}

const output = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(), "pets-review-"));

const root = resolve(import.meta.dirname, "smoke");

const temp = mkdtempSync(join(tmpdir(), "pets-electron-"));

try {
  await build({
    root,
    configFile: false,
    base: "./",
    publicDir: false,
    plugins: [
      petArt()
    ],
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

  for (let pair = 0; pair < count; pair++) {
    if (selected !== undefined && Number(selected) !== pair) {
      continue;
    }

    const name = `${kinds[pair * 2]}-${kinds[(pair * 2 + 1) % kinds.length]}`;

    const profile = join(temp, name);

    const folder = selected === undefined ? join(output, name) : output;

    mkdirSync(profile);
    mkdirSync(folder, {
      recursive: true
    });
    console.info(`检查双宠 PETS_PAIR=${pair}，${name}`);
    execFileSync(electron, [
      `--user-data-dir=${profile}`,
      join(root, "window.ts"),
      join(temp, "page/index.html"),
      folder
    ], {
      env: {
        ...env,
        PETS_PAIR: String(pair)
      },
      timeout: 120_000,
      stdio: "inherit"
    });
  }
} finally {
  rmSync(temp, {
    force: true,
    recursive: true
  });
}
