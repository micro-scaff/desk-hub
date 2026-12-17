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

// sharp 0.32 通过安装脚本下载预编译文件。跨平台打包时禁止回退到本机编译。
export default async function prepareWin7Sharp(app, arch) {
  const cwd = resolve(app, "node_modules/sharp");

  const fromSharp = createRequire(resolve(cwd, "package.json"));

  function install(script) {
    return run(process.execPath, [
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
