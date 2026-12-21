import {
  Arch,
  Platform
} from "electron-builder";

import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  dirname,
  join
} from "node:path";
import test from "node:test";

import pkg from "../package.json" with { type: "json" };
import checkWindowsPackage from "../scripts/check-win.mjs";
import windowsRuntime from "../scripts/office/windowsRuntime.mjs";
import windowsInstaller from "../scripts/pack-win.mjs";

test("常规版和 Win7 各生成一个包含 x64、ia32 的离线 NSIS 安装包", () => {
  for (const win7 of [
    false,
    true
  ]) {
    const archs = win7 ? [
      "ia32",
      "x64"
    ] : [
      "x64",
      "ia32"
    ];

    const {
      targets, config
    } = windowsInstaller("app", archs, win7);

    const windows = targets.get(Platform.WINDOWS);

    assert.deepEqual(windows.get(Arch.x64), [
      "nsis"
    ]);
    assert.deepEqual(windows.get(Arch.ia32), [
      "nsis"
    ]);
    assert.equal(config.concurrency.jobs, 1);
    assert.equal(config.nsis.buildUniversalInstaller, true);
    assert.equal(config.directories.output, win7 ? "release/win7" : "release/windows");
    assert.equal(config.nsis.artifactName, `DeskHub-${pkg.version}-Windows-${win7 ? "7-SP1" : "10-11"}.exe`);
    assert.equal(config.nsis.include, win7 ? undefined : "scripts/require-windows-10.nsh");
    assert.equal(config.electronVersion, win7 ? "22.3.27" : undefined);
  }
});

test("单架构构建不能覆盖双架构安装包，重复架构不能冒充双架构", () => {
  for (const arch of [
    "ia32",
    "x64"
  ]) {
    const modern = windowsInstaller("app", [
      arch
    ], false);

    const legacy = windowsInstaller("app", [
      arch
    ], true);

    assert.equal(modern.config.directories.output, arch === "x64" ? "release/win64" : "release/win32");
    assert.equal(legacy.config.directories.output, `release/win7/${arch}`);
    assert.throws(() => {
      return windowsInstaller("app", [
        arch,
        arch
      ], false);
    }, /不支持的 Windows 架构/);
  }
});

// 只构造检查器会读取的字段。测试无需下载真实的 Windows 程序或运行安装器。
function executable(arch, subsystem = 10) {
  const header = Buffer.alloc(144);

  header.write("MZ");
  header.writeUInt32LE(64, 60);
  header.write("PE", 64);
  header.writeUInt16LE(arch === "x64" ? 0x86_64 : 0x1_4C, 68);
  header.writeUInt16LE(subsystem, 64 + 72);

  return header;
}

function prepare(t, arch, electronVersion) {
  const folder = mkdtempSync(join(tmpdir(), "deskhub-package-"));

  t.after(() => {
    rmSync(folder, {
      recursive: true,
      force: true
    });
  });

  function write(name, bytes) {
    const path = join(folder, "resources/app.asar.unpacked/node_modules", name);

    mkdirSync(dirname(path), {
      recursive: true
    });
    writeFileSync(path, bytes);
  }

  function check() {
    checkWindowsPackage({
      electronPlatformName: "win32",
      arch: Arch[arch],
      appOutDir: folder,
      packager: {
        config: {
          electronVersion
        }
      }
    });
  }

  const app = join(folder, "DeskHub.exe");

  return {
    app,
    write,
    check
  };
}

test("Windows x64 同时需要原生和 WASM 运行时，同名的错误架构文件不能通过打包检查", t => {
  const {
    app, write, check
  } = prepare(t, "x64", "42.11.18");

  const sharp = "@img/sharp-win32-x64/lib/";

  const native = "onnxruntime-node/bin/napi-v6/win32/x64/";

  const wasm = "onnxruntime-web/dist/";

  const binary = executable("x64");

  writeFileSync(app, binary);
  write(`${sharp }sharp-win32-x64.node`, binary);
  write(`${sharp }libvips-42.dll`, binary);
  write(`${sharp }libvips-cpp-8.17.3.dll`, binary);
  write(`${wasm }ort.node.min.mjs`, "export {}");
  write(`${wasm }ort-wasm-simd-threaded.mjs`, "export {}");
  write(`${native }onnxruntime_binding.node`, binary);
  assert.throws(check, /ort-wasm-simd-threaded\.wasm/);
  write(`${wasm }ort-wasm-simd-threaded.wasm`, "wasm");
  assert.throws(check, /onnxruntime\.dll/);
  write(`${native }onnxruntime.dll`, binary);
  assert.doesNotThrow(check);

  write(`${sharp }sharp-win32-x64.node`, executable("ia32"));
  assert.throws(check, /sharp-win32-x64\.node.*Windows x64/);
});

test("Win7 包拦截最低子系统版本过高的程序，常规 Windows 包允许 10.0", t => {
  const {
    app, check
  } = prepare(t, "ia32", "22.3.27");

  writeFileSync(app, executable("ia32"));
  assert.throws(check, /DeskHub\.exe.*Windows 7 ia32/);
});

test("内置 LibreOffice 仅复制对应架构的运行库并保留私有字体，错误架构不能冒充必需依赖", async t => {
  async function check(arch) {
    const {
      app
    } = prepare(t, arch);

    const root = join(dirname(app), "msi");

    const program = join(dirname(app), "office/program");

    for (const folder of [
      program,
      join(root, "System"),
      join(root, "System64"),
      join(root, "Fonts"),
      join(root, "program/shlxthdl")
    ]) {
      mkdirSync(folder, {
        recursive: true
      });
    }

    writeFileSync(join(program, "soffice.bin"), executable(arch));
    writeFileSync(join(root, "Fonts", "Carlito.ttf"), "font");
    writeFileSync(join(root, "program/shlxthdl/msvcp140.dll"), executable(arch));

    for (const machine of [
      "ia32",
      "x64"
    ]) {
      const system = join(root, machine === "x64" ? "System64" : "System");

      for (const dll of [
        "msvcp140_1.dll",
        "msvcp140_2.dll",
        "msvcp140_atomic_wait.dll",
        "vcruntime140.dll",
        "vcruntime140_1.dll"
      ]) {
        writeFileSync(join(system, dll), executable(machine));
      }

      if (machine !== arch) {
        writeFileSync(join(system, "msvcp140.dll"), executable(machine));
      }
    }

    const arm64 = executable("x64");

    arm64.writeUInt16LE(0xAA_64, 68);
    writeFileSync(join(root, "System64", "msvcp140.dll"), arm64);
    await assert.rejects(windowsRuntime(root, program), /缺少.*msvcp140\.dll/);

    const folder = arch === "x64" ? "System64" : "System";

    writeFileSync(join(root, folder, "msvcp140.dll"), executable(arch));
    await windowsRuntime(root, program);
    assert.deepEqual(readFileSync(join(program, "vcruntime140.dll")), executable(arch));
    assert.equal(readFileSync(join(program, "../share/fonts/truetype/Carlito.ttf"), "utf8"), "font");
  }

  await check("x64");
  await check("ia32");
});
