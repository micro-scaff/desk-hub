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

function prepareApp(app, arch) {
  const {
    name, productName, version, description, main
  } = pkg;

  // 渲染进程依赖已由 Vite 打包，主进程和推理进程只需下面两个运行时依赖。
  const runtime = arch === "ia32" ? "onnxruntime-web" : "onnxruntime-node";

  const dependencies = {
    sharp: pkg.dependencies.sharp,
    [runtime]: pkg.dependencies[runtime] ?? pkg.devDependencies[runtime]
  };

  writeFileSync(join(app, "package.json"), JSON.stringify({
    name,
    productName,
    version,
    description,
    main,
    dependencies
  }));
  copyFileSync("package-lock.json", join(app, "package-lock.json"));
  cpSync("out", join(app, "out"), {
    recursive: true
  });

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
}

async function pack(arch) {
  if (arch !== "x64" && arch !== "ia32") {
    throw new Error(`不支持的 Windows 架构：${arch}`);
  }

  const app = mkdtempSync(join(tmpdir(), `deskhub-${arch}-`));

  try {
    prepareApp(app, arch);

    await build({
      targets: Platform.WINDOWS.createTarget("nsis", Arch[arch]),
      publish: "never",
      config: {
        directories: {
          app,
          output: arch === "x64" ? "release/win64" : "release/win32"
        }
      }
    });
  } finally {
    rmSync(app, {
      recursive: true,
      force: true
    });
  }
}

for (const arch of process.argv.slice(2)) {
  // eslint-disable-next-line no-await-in-loop -- 两次打包共用 electron-builder 的工具缓存。
  await pack(arch);
}
