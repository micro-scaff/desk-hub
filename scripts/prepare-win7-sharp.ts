import {
  execFile
} from "node:child_process";
import {
  createHash
} from "node:crypto";
import {
  readFileSync
} from "node:fs";
import {
  createRequire
} from "node:module";
import {
  resolve
} from "node:path";
import {
  promisify
} from "node:util";

const run = promisify(execFile);

// sharp 自行校验 libvips。这里固定官方 v0.32.6 N-API 7 预编译包的另外两个文件。
const checksums = {
  ia32: "A6DiLpEOSDjYneQs3SHvBo4MrutBAdzepGqpflIh9xM=",
  x64: "S9LVVp1ZQzaQePmjGZ0Sggxoj5mDP6zNxKJVwRHkcxQ="
};

/**
 * 为 Windows 7 安装并校验 sharp 预编译文件，避免跨平台打包时回退到本机编译。
 * @param app 临时应用目录。
 * @param arch 安装包的目标架构。
 * @returns 安装和校验任务，文件不匹配时抛出错误。
 */
export default async function prepareWin7Sharp(app: string, arch: keyof typeof checksums): Promise<void> {
  const cwd = resolve(app, "node_modules/sharp");

  const fromSharp = createRequire(resolve(cwd, "package.json"));

  async function install(script: string): Promise<void> {
    await run(process.execPath, [
      script
    ], {
      cwd,
      env: {
        ...process.env,
        npm_config_platform: "win32",
        npm_config_arch: arch,
        SHARP_IGNORE_GLOBAL_LIBVIPS: "1"
      }
    });
  }

  await install("install/libvips.js");
  await install("install/dll-copy.js");
  await install(fromSharp.resolve("prebuild-install/bin.js"));

  const binaries = resolve(cwd, "build/Release");

  const checksum = createHash("sha256").
      update(readFileSync(resolve(binaries, `sharp-win32-${arch}.node`))).
      update(readFileSync(resolve(binaries, "libvips-cpp.dll"))).
      digest("base64");

  if (checksum !== checksums[arch]) {
    throw new Error(`Windows 7 ${arch} 版 sharp 预编译文件校验失败`);
  }
}
