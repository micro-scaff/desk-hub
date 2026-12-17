import {
  Arch
} from "electron-builder";

import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempDisposableSync,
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

import checkWindowsPackage from "../scripts/check-win.mjs";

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
  const folder = mkdtempDisposableSync(join(tmpdir(), "deskhub-package-"));

  t.after(() => {
    folder.remove();
  });

  function write(name, bytes) {
    const path = join(folder.path, "resources/app.asar.unpacked/node_modules", name);

    mkdirSync(dirname(path), {
      recursive: true
    });
    writeFileSync(path, bytes);
  }

  function check() {
    checkWindowsPackage({
      electronPlatformName: "win32",
      arch: Arch[arch],
      appOutDir: folder.path,
      packager: {
        config: {
          electronVersion
        }
      }
    });
  }

  const app = join(folder.path, "DeskHub.exe");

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
