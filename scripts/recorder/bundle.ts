/** 准备并校验安装包中的录屏引擎、字幕资源和许可文件。 */
import {
  execFileSync
} from "node:child_process";
import {
  createHash
} from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  join,
  resolve
} from "node:path";

import {
  checkExecutable
} from "../check-win.ts";
import cleanupBuildTemp from "../cleanup-build-temp.ts";
import transfer from "../office/transfer.ts";
import bundleCaptions from "./bundle-captions.ts";

// 固定 npm 发布包的 SHA-512，老系统和 32 位使用不依赖新版 Windows 运行库的构建。
const packages: Record<string, string | undefined> = {
  "darwin-arm64-9.0.2": "PhoVSG3pUti6ZlCcftQjfnrqkIt8TIfjuvj7N3yrTe0HucA7K/tEVGfRfDdnQ+YsiekvKdpfh2a3/9bepuCcvw==",
  "win32-x64-9.0.2": "ZmG0sLKb3Zh011cb/3JUfejLuXF9RLUEPOQzw1Uj6EzOOaIxNdzIvGZlS0C5Szn2c/kQFiM+riFJnqKbgSbeFg==",
  "win32-x64-4.1.0": "Drt5u2vzDnIONf4ZEkKtFlbvwj6rI3kxw1Ck9fpudmtgaZIHD4ucsWB2lCZBXRxJgXR+2IMSti+4rtM4C4rXgg==",
  "win32-ia32-4.1.0": "FV2D7RlaZv/lrtdhaQ4oETwoFUsUjlUiasiZLDxhEUPdNDWcH1OU9K1xTvqz+OXLdsmYelUDuBS/zkMOTtlUAw=="
};

async function archive(name: string, url: string): Promise<string> {
  const sha = packages[name];

  if (!sha) {
    throw new Error(`无对应录屏引擎构建：${name}`);
  }

  const cache = resolve(".cache/recorder");

  mkdirSync(cache, {
    recursive: true
  });
  const file = join(cache, `${name}.tgz`);

  const part = `${file}.${process.pid}.part`;

  const cached = existsSync(file);

  try {
    if (!cached) {
      await transfer(url, part);
    }

    const digest = createHash("sha512").update(readFileSync(cached ? file : part)).digest("base64");

    if (digest !== sha) {
      throw new Error(`FFmpeg 归档校验失败：${file}，请清理该构建缓存后重试。`);
    }

    if (!cached) {
      renameSync(part, file);
    }

    return file;
  } finally {
    rmSync(part, {
      force: true
    });
  }
}

/**
 * 从已校验的发行包中提取录屏引擎，并写入对应的许可证和来源信息。
 * @param target 录屏资源输出目录。
 * @param key 目标平台与架构组成的资源标识。
 * @param binary 目标平台的 FFmpeg 可执行文件名。
 * @param legacy 是否使用兼容 Win7 或 32 位系统的发行包。
 * @returns {Promise<void>} 引擎和说明文件复制完成后结束。
 */
async function install(target: string, key: string, binary: string, legacy: boolean): Promise<void> {
  const version = legacy ? "4.1.0" : "9.0.2";

  const pkg = legacy ? `@ffmpeg-installer/${key}` : `@seankit/ffmpeg-${key}`;

  const url = `https://registry.npmjs.org/${pkg}/-/${pkg.split("/", 2)[1]}-${version}.tgz`;

  const path = await archive(`${key}-${version}`, url);

  const temp = mkdtempSync(join(tmpdir(), "deskhub-ffmpeg-"));

  try {
    const tool = legacy ? `package/${binary}` : `package/bin/${binary}`;

    execFileSync(process.platform === "win32" ? "tar.exe" : "tar", [
      "-xzf",
      path,
      "-C",
      temp,
      tool,
      ...legacy ? [] : [
        "package/BUILDINFO.json"
      ]
    ], {
      windowsHide: true
    });
    copyFileSync(join(temp, tool), join(target, binary));
    copyFileSync(resolve("scripts/recorder/FFmpeg-GPLv3.txt"), join(target, "FFmpeg-GPLv3.txt"));

    if (!legacy) {
      copyFileSync(join(temp, "package/BUILDINFO.json"), join(target, "FFmpeg-BUILDINFO.json"));
    }

    const source = legacy ? "https://github.com/FFmpeg/FFmpeg/commit/f22fcd4" : "https://ffmpeg.org/releases/ffmpeg-9.0.2.tar.xz";

    writeFileSync(join(target, "FFmpeg-NOTICE.txt"), [
      "FFmpeg © the FFmpeg developers. Distributed as a separate executable.",
      `Binary package: ${pkg}@${version} (${legacy ? "20181217-f22fcd4" : version})`,
      `Archive: ${url}`,
      "License: GNU GPL v3, see FFmpeg-GPLv3.txt.",
      `FFmpeg source: ${source}`,
      "Run ffmpeg -version for the exact configuration of this build.",
      ""
    ].join("\n"));
  } finally {
    cleanupBuildTemp(temp);
  }
}

/**
 * 优先复制本地目标架构的录制资源，缺少 FFmpeg 时使用固定摘要的静态发行版。
 * @param target 应用资源目录下的 recorder 目录。
 * @param platform 目标系统。
 * @param arch 目标架构。
 * @param win7 是否为 Windows 7 兼容版。
 * @returns 引擎归档、架构及本机编码器校验完成后结束。
 */
export default async function bundle(target: string, platform: string, arch: string, win7 = false): Promise<void> {
  const key = `${platform}-${arch}`;

  const local = resolve("resources/recorder", key);

  const binary = platform === "win32" ? "ffmpeg.exe" : "ffmpeg";

  const file = join(target, binary);

  mkdirSync(target, {
    recursive: true
  });

  if (existsSync(local)) {
    cpSync(local, target, {
      recursive: true,
      dereference: true
    });
  }

  await bundleCaptions(target, platform, arch, win7);

  if (!existsSync(join(local, binary))) {
    await install(target, key, binary, win7 || arch === "ia32");
  }

  if (readFileSync(file).includes("--enable-nonfree")) {
    throw new Error("无法打包启用了 nonfree 的 FFmpeg，请使用允许分发的版本。");
  }

  if (platform === "win32") {
    checkExecutable(file, arch, win7);
  } else {
    chmodSync(file, 0o755);
  }

  if (platform === process.platform && (arch === process.arch || platform === "win32")) {
    const available = execFileSync(file, [
      "-hide_banner",
      "-encoders"
    ], {
      encoding: "utf8",
      windowsHide: true,
      timeout: 20_000
    });

    for (const codec of [
      "libx264",
      "libvpx-vp9",
      "libopus",
      "libmp3lame",
      "aac",
      "gif",
      "pcm_s16le"
    ]) {
      if (!available.includes(` ${codec} `)) {
        throw new Error(`录屏引擎缺少编码器 ${codec}：${file}`);
      }
    }
  }
}
