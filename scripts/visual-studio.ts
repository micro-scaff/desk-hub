/** 为窗口助手和离线字幕编译选择对应版本的 Visual Studio C++ 工具集。 */
import {
  execFileSync
} from "node:child_process";
import {
  existsSync,
  readdirSync
} from "node:fs";
import {
  join
} from "node:path";

interface IInstallation {
  installationPath: string;
  installationVersion: string;
}

interface IVisualStudio {
  installation: string;
  compatible?: {
    generator: string;
    version: string;
  };
}

/**
 * 常规版沿用最新的 MSVC，Win7 从已安装实例中查找 v143 的 14.44 补丁版本。
 * @param win7 是否需要兼容 Windows 7 的编译器。
 * @returns 安装目录和可选的兼容工具集信息，未找到时返回 undefined。
 */
export default function visualStudio(win7: boolean): IVisualStudio | undefined {
  const root = process.env["ProgramFiles(x86)"] ?? process.env.ProgramFiles;

  if (process.platform !== "win32" || !root) {
    return;
  }

  const where = join(root, "Microsoft Visual Studio", "Installer", "vswhere.exe");

  if (!existsSync(where)) {
    return;
  }

  const result = execFileSync(where, [
    "-products",
    "*",
    ...win7 ? [
      "-format",
      "json"
    ] : [
      "-latest",
      "-requires",
      "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
      "-property",
      "installationPath"
    ],
    "-utf8"
  ], {
    encoding: "utf8"
  }).trim();

  if (!result) {
    return;
  }

  if (!win7) {
    return {
      installation: result
    };
  }

  const installations: IInstallation[] = JSON.parse(result);

  for (const {
    installationPath: installation, installationVersion
  } of installations) {
    const generator = installationVersion.startsWith("18.") ? "Visual Studio 18 2026" : "Visual Studio 17 2022";

    const tools = join(installation, "VC", "Tools", "MSVC");

    if (!(/^(?:17|18)\./u).test(installationVersion) || !existsSync(tools)) {
      continue;
    }

    // 不能只查最新 VS，兼容工具集可能随另一套 VS 安装，也可能与新版编译器并存。
    const [
      version
    ] = readdirSync(tools).filter(name => {
      return (/^14\.44\.\d+$/u).test(name) &&
        existsSync(join(tools, name, "bin", "Hostx64", "x64", "cl.exe")) &&
        existsSync(join(tools, name, "bin", "Hostx64", "x86", "cl.exe"));
    }).toSorted((left, right) => {
      return right.localeCompare(left, "en", {
        numeric: true
      });
    });

    if (version) {
      return {
        installation,
        compatible: {
          generator,
          version
        }
      };
    }
  }
}
