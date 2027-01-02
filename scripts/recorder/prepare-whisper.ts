/**
 * 在目标系统用本机 CMake 和 C++ 工具链编译并验证离线转写程序。
 * 运行 node scripts/recorder/prepare-whisper.ts，可通过 CMAKE 指定 CMake 的绝对路径。
 */
import {
  execFileSync
} from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  readFileSync
} from "node:fs";
import {
  join,
  resolve
} from "node:path";

import {
  checkExecutable
} from "../check-win.ts";
import visualStudio from "../visual-studio.ts";
import download from "./download.ts";
import prepareModel from "./prepare-model.ts";

const source = "whisper.cpp-1.8.2";

const work = resolve(".cache/recorder", source);

const src = join(work, source);

const cmake = process.env.CMAKE || "cmake";

const win = process.platform === "win32";

const studio = win ? visualStudio(true) : undefined;

if (win && !studio?.compatible) {
  throw new Error("Windows 和 Win7 共用离线转写程序，请在 Visual Studio 2022 或 2026 中安装 MSVC v143 14.44 x86/x64 生成工具。");
}

/**
 * 在源码缓存目录执行命令，直接保留原始编译和自测日志。
 * @param command 命令或程序路径。
 * @param args 命令参数。
 * @returns {void} 无返回值。
 */
function run(command: string, ...args: string[]): void {
  execFileSync(command, args, {
    cwd: work,
    stdio: "inherit",
    windowsHide: true
  });
}

const archive = await download({
  file: "whisper.tar.gz",
  url: "https://codeload.github.com/ggml-org/whisper.cpp/tar.gz/refs/tags/v1.8.2",
  sha256: "bcee25589bb8052d9e155369f6759a05729a2022d2a8085c1aa4345108523077",
  label: "whisper.cpp 源码"
}, work);

run(cmake, "-E", "tar", "xf", archive);
const model = await prepareModel();

/**
 * 编译目标架构，校验 Windows 可执行程序并试跑转写后再复制到录屏资源目录。
 * @param arch 构建目标架构。
 * @returns {void} 无返回值。
 */
function compile(arch: string): void {
  const target = resolve("resources/recorder", `${process.platform}-${arch}`);

  // CMake 不允许在既有构建目录切换工具集，按实际补丁版本隔离缓存。
  const build = join(work, studio?.compatible ? `build-${arch}-${studio.compatible.version}` : `build-${arch}`);

  // Windows 兼容包沿用相同可执行程序，避免依赖新系统和仅新型号 CPU 支持的指令。
  run(cmake, "-S", src, "-B", build, "-DCMAKE_BUILD_TYPE=Release", "-DWHISPER_BUILD_TESTS=OFF", "-DBUILD_SHARED_LIBS=OFF", "-DGGML_NATIVE=OFF", "-DGGML_METAL=OFF", ...studio?.compatible ? [
    "-G",
    studio.compatible.generator,
    `-DCMAKE_GENERATOR_INSTANCE=${studio.installation.replaceAll("\\", "/")}`,
    "-T",
    `v143,version=${studio.compatible.version}`,
    "-A",
    arch === "ia32" ? "Win32" : "x64",
    "-DCMAKE_POLICY_DEFAULT_CMP0091=NEW",
    "-DCMAKE_MSVC_RUNTIME_LIBRARY=MultiThreaded",
    "-DGGML_WIN_VER=0x0601",
    "-DGGML_OPENMP=OFF",
    "-DGGML_SSE42=OFF",
    "-DGGML_AVX=OFF",
    "-DGGML_AVX2=OFF",
    "-DGGML_BMI2=OFF"
  ] : []);
  run(cmake, "--build", build, "--target", "whisper-cli", "--config", "Release", "-j", "4");

  const binary = win ? "whisper-cli.exe" : "whisper-cli";

  const cli = join(build, "bin", win ? "Release" : "", binary);

  if (win) {
    checkExecutable(cli, arch, true);
  }

  const report = join(build, "speech-test");

  run(cli, "-m", model, "-l", "auto", "-np", "-nf", "-oj", "-of", report, "-f", join(src, "samples/jfk.wav"));
  const result = JSON.parse(readFileSync(`${report}.json`, "utf8"));

  if (!result.transcription?.length) {
    throw new Error(`${arch} 离线字幕自测未识别到语音。`);
  }

  mkdirSync(target, {
    recursive: true
  });
  copyFileSync(cli, join(target, binary));
  copyFileSync(join(src, "LICENSE"), join(target, "whisper-LICENSE.txt"));
  console.info("已准备并验证离线语音程序", target);
}

compile(process.arch);

if (win && process.arch === "x64") {
  compile("ia32");
}
