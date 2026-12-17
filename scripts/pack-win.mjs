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
import prepareWin7Sharp from "./prepare-win7-sharp.mjs";
import win7Runtime from "./win7/package.json" with { type: "json" };

const win7 = process.argv[2] === "--win7";

function prepareApp(app, arch) {
  const {
    name, productName, version, description, main
  } = pkg;

  // 常规版都带本地 WASM。x64 优先加载原生绑定，缺少系统运行库时仍能离线推理。
  // Win7 沿用独立锁文件，避免把需要新版 Node 的依赖带进 Electron 22。
  const dependencies = win7 ? win7Runtime.dependencies : {
    sharp: pkg.dependencies.sharp,
    "onnxruntime-web": pkg.devDependencies["onnxruntime-web"],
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
  copyFileSync(win7 ? "scripts/win7/package-lock.json" : "package-lock.json", join(app, "package-lock.json"));
  cpSync(win7 ? "dist/win7" : "out", join(app, "out"), {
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

    const config = {
      directories: {
        app,
        output: arch === "x64" ? "release/win64" : "release/win32"
      }
    };

    if (win7) {
      await prepareWin7Sharp(app, arch);
      config.electronVersion = "22.3.27";
      config.directories.output = `release/win7/${arch}`;
      config.nsis = {
        artifactName: `DeskHub-Win7-${pkg.version}-${arch}.exe`
      };
    } else {
      config.nsis = {
        include: "scripts/require-windows-10.nsh"
      };
    }

    await build({
      targets: Platform.WINDOWS.createTarget("nsis", Arch[arch]),
      publish: "never",
      config
    });
  } finally {
    rmSync(app, {
      recursive: true,
      force: true
    });
  }
}

const targets = process.argv.slice(win7 ? 3 : 2);

for (const arch of targets) {
  // eslint-disable-next-line no-await-in-loop -- 两次打包共用 electron-builder 的工具缓存。
  await pack(arch);
}
