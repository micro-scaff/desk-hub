import {
  Arch,
  build,
  Platform
} from "electron-builder";

import {
  execFileSync
} from "node:child_process";
import {
  copyFileSync,
  cpSync,
  mkdtempSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";

import pkg from "../package.json" with { type: "json" };
import buildWindowSnapshot from "./build-window-snapshot.mjs";
import prepareWin7Sharp from "./prepare-win7-sharp.mjs";
import win7Runtime from "./win7/package.json" with { type: "json" };

function writeManifest(app, arch, win7) {
  const {
    name, productName, version, description, main
  } = pkg;

  // 常规版都带本地 WASM。x64 优先加载原生绑定，缺少系统运行库时仍能离线推理。
  // Win7 沿用独立锁文件，避免把需要新版 Node 的依赖带进 Electron 22。
  const dependencies = win7 ? win7Runtime.dependencies : {
    sharp: pkg.dependencies.sharp,
    "onnxruntime-web": pkg.dependencies["onnxruntime-web"],
    ...(arch === "x64") && {
      "onnxruntime-node": pkg.dependencies["onnxruntime-node"]
    }
  };

  writeFileSync(join(app, "package.json"), JSON.stringify({
    name,
    productName,
    version,
    description,
    main,
    dependencies
  }));
}

async function installRuntime(app, arch, win7) {
  writeManifest(app, arch, win7);
  buildWindowSnapshot(arch, join(app, "out", "main"));

  // 只在临时应用目录安装目标平台的预编译包，保留本机开发环境。
  execFileSync(process.execPath, [
    process.env.npm_execpath,
    "ci",
    "--os=win32",
    `--cpu=${arch}`,
    "--omit=dev",
    "--include=optional",
    "--ignore-scripts",
    "--prefer-offline",
    "--no-audit",
    "--no-fund"
  ], {
    cwd: app,
    stdio: "inherit"
  });

  if (win7) {
    await prepareWin7Sharp(app, arch);
  }
}

function windowsInstaller(app, archs, win7) {
  const targets = archs.map(arch => {
    if (arch !== "x64" && arch !== "ia32") {
      throw new Error(`不支持的 Windows 架构：${arch}`);
    }

    return Arch[arch];
  });

  if (targets.length === 0 || new Set(targets).size !== targets.length) {
    throw new Error(`不支持的 Windows 架构：${archs.join(", ")}`);
  }

  const config = {
    directories: {
      app
    },

    // 共用一个临时目录。上一架构拷贝和校验完成后，才允许 npm ci 替换其依赖。
    concurrency: {
      jobs: 1
    },
    beforePack(context) {
      return installRuntime(app, Arch[context.arch], win7);
    },
    nsis: {}
  };

  if (win7) {
    config.electronVersion = "22.3.27";
  } else {
    config.nsis.include = "scripts/require-windows-10.nsh";
  }

  // 双架构文件名包含 ${arch} 时，electron-builder 还会额外生成两个单架构包。
  if (archs.length === 2) {
    config.directories.output = win7 ? "release/win7" : "release/windows";
    config.nsis.buildUniversalInstaller = true;
    config.nsis.artifactName = `DeskHub-${pkg.version}-Windows-${win7 ? "7-SP1" : "10-11"}.exe`;
  } else if (win7) {
    config.directories.output = `release/win7/${archs[0]}`;
    config.nsis.artifactName = `DeskHub-Win7-${pkg.version}-${archs[0]}.exe`;
  } else {
    config.directories.output = archs[0] === "x64" ? "release/win64" : "release/win32";
  }

  return {
    targets: Platform.WINDOWS.createTarget("nsis", ...targets),
    publish: "never",
    config
  };
}

if (import.meta.main) {
  const win7 = process.argv[2] === "--win7";

  const archs = process.argv.slice(win7 ? 3 : 2);

  const app = mkdtempSync(join(tmpdir(), "deskhub-windows-"));

  try {
    const options = windowsInstaller(app, archs, win7);

    // electron-builder 会在首次 beforePack 之前读取应用元数据。
    writeManifest(app, archs[0], win7);
    copyFileSync(win7 ? "scripts/win7/package-lock.json" : "package-lock.json", join(app, "package-lock.json"));
    cpSync(win7 ? "dist/win7" : "out", join(app, "out"), {
      recursive: true
    });
    await build(options);
  } finally {
    rmSync(app, {
      recursive: true,
      force: true
    });
  }
}

export default windowsInstaller;
