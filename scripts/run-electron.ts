/**
 * macOS 程序坞使用应用包的名称和图标，Electron 内部的 app.name 只影响应用自身。
 */
import vite from "electron-vite/package.json" with { type: "json" };
import type {
  OutputInfo
} from "sharp";

import {
  execFileSync
} from "node:child_process";
import {
  createHash
} from "node:crypto";
import {
  constants,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync
} from "node:fs";
import {
  join,
  resolve
} from "node:path";

import pkg from "../package.json" with { type: "json" };
import prepareDevelopment from "./office/development.ts";

async function createIcon(folder: string, output: string): Promise<void> {
  const {
    default: sharp
  } = await import("sharp");

  const set = join(folder, "DeskHub.iconset");

  const images: Promise<OutputInfo>[] = [];

  mkdirSync(set);

  for (const size of [
    16,
    32,
    128,
    256,
    512
  ]) {
    for (const scale of [
      1,
      2
    ]) {
      const name = `icon_${size}x${size}${scale === 2 ? "@2x" : ""}.png`;

      images.push(sharp("resources/icon.png").resize(size * scale).toFile(join(set, name)));
    }
  }

  await Promise.all(images);
  execFileSync("/usr/bin/iconutil", [
    "-c",
    "icns",
    set,
    "-o",
    output
  ]);
}

async function macRuntime(): Promise<string> {
  const {
    default: electron
  } = await import("electron");

  // 启动器在 Node 中运行，导入值应为 Electron 可执行文件路径。
  if (typeof electron !== "string") {
    throw new TypeError("请使用 Node.js 运行开发启动器");
  }

  const source = resolve(electron, "../../..");

  const {
    productName
  } = pkg;

  const key = createHash("sha256").
      update(readFileSync(join(source, "Contents/Info.plist"))).
      update(readFileSync("resources/icon.png")).
      update(readFileSync(import.meta.filename)).
      digest("hex").slice(0, 12);

  const cache = resolve("node_modules/.cache", `deskhub-${process.arch}-${key}`);

  const bundle = join(cache, `${productName}.app`);

  // 保留内部可执行文件名 Electron，确保热更新和本地资源路径仍按开发模式处理。
  const executable = join(bundle, "Contents/MacOS/Electron");

  if (existsSync(executable)) {
    return executable;
  }

  mkdirSync(cache, {
    recursive: true
  });

  const temp = mkdtempSync(join(cache, "build-"));

  const copy = join(temp, `${productName}.app`);

  const contents = join(copy, "Contents");

  try {
    cpSync(source, copy, {
      recursive: true,
      verbatimSymlinks: true,
      mode: constants.COPYFILE_FICLONE
    });

    const metadata = {
      CFBundleDisplayName: productName,
      CFBundleName: productName,
      CFBundleIdentifier: "com.deskhub.desktop.dev",
      CFBundleIconFile: `${productName}.icns`
    };

    for (const [
      key,
      value
    ] of Object.entries(metadata)) {
      execFileSync("/usr/bin/plutil", [
        "-replace",
        key,
        "-string",
        value,
        join(contents, "Info.plist")
      ]);
    }

    await createIcon(temp, join(contents, "Resources", metadata.CFBundleIconFile));
    renameSync(copy, bundle);
  } finally {
    rmSync(temp, {
      recursive: true,
      force: true
    });
  }

  return executable;
}

try {
  await prepareDevelopment();
} catch (error) {
  console.warn("内置 LibreOffice 准备失败，文档转换暂不可用。", error);
}

if (process.platform === "darwin" && !process.env.ELECTRON_EXEC_PATH) {
  process.env.ELECTRON_EXEC_PATH = await macRuntime();
}

// 继续走原有 CLI，保留 dev、preview 和用户传入的额外参数。
await import(new URL(vite.bin["electron-vite"], import.meta.resolve("electron-vite/package.json")).href);
