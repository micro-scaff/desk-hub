import {
  zipSync
} from "fflate";

import assert from "node:assert/strict";
import childProcess from "node:child_process";
import {
  createHash
} from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  syncBuiltinESMExports
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  dirname,
  join
} from "node:path";
import test from "node:test";

import convertOffice from "@/shared/office/main/convertOffice";
import findOffice from "@/shared/office/main/findOffice";
import runOffice from "@/shared/office/main/runOffice";
import saveOutput from "@/shared/office/main/saveOutput";

import downloadOffice from "../scripts/office/download.ts";
import officeRelease from "../scripts/office/release.ts";

function temporary(t) {
  const folder = mkdtempSync(join(tmpdir(), "office test "));

  t.after(() => {
    rmSync(folder, {
      recursive: true,
      force: true
    });
  });

  return folder;
}

test("Mac、Windows 双架构和 Win7 分别选择带固定摘要和源码地址的内置引擎", () => {
  const releases = [
    officeRelease("darwin", "arm64", false),
    officeRelease("win32", "x64", false),
    officeRelease("win32", "ia32", false),
    officeRelease("win32", "x64", true),
    officeRelease("win32", "ia32", true)
  ];

  assert.match(releases[0].name, /MacOS_aarch64\.dmg$/);
  assert.match(releases[1].name, /Win_x86-64\.msi$/);
  assert.match(releases[2].name, /Win_x86\.msi$/);
  assert.match(releases[3].name, /25\.2\..*Win_x86-64\.msi$/);
  assert.match(releases[4].name, /25\.2\..*Win_x86\.msi$/);
  for (const item of releases.slice(0, 3)) {
    assert.match(item.urls[0], /^https:\/\/download\.documentfoundation\.org\/libreoffice\/stable\//);
    assert.match(item.urls[1], /^https:\/\/downloadarchive\.documentfoundation\.org\/libreoffice\/old\//);
  }

  const archive = "https://downloadarchive.documentfoundation.org/libreoffice/old/25.2.7.2/win";

  const mirror = "https://wapt.tranquil.it/store/en/wapt/tis-libreoffice-still_25.2.7";

  assert.deepEqual(releases[3].urls, [
    `${archive}/x86_64/LibreOffice_25.2.7.2_Win_x86-64.msi`,
    `${mirror}-40_x64_windows_6.1_PROD.wapt`
  ]);
  assert.deepEqual(releases[4].urls, [
    `${archive}/x86/LibreOffice_25.2.7.2_Win_x86.msi`,
    `${mirror}-39_x86_windows_6.1_PROD.wapt`
  ]);
  assert.equal(new Set(releases.map(item => {
    assert.match(item.hash, /^[a-f0-9]{64}$/);
    assert.ok(item.source.endsWith(`/${item.full}/src/`));

    return item.hash;
  })).size, releases.length);

  assert.throws(() => {
    officeRelease("win32", "arm64", false);
  }, /没有匹配/);
});

function mockDownload(t, download) {
  const curl = t.mock.method(childProcess, "execFileSync", (command, args) => {
    const target = args[args.indexOf("--output") + 1];

    download(args.at(-1), target);
  });

  syncBuiltinESMExports();
  t.after(() => {
    curl.mock.restore();
    syncBuiltinESMExports();
  });
}

test("Win7 归档返回 500 时仅提取备用包中的目标 MSI，校验成功后复用缓存", async t => {
  const cache = temporary(t);

  const release = officeRelease("win32", "ia32", true);

  const msi = Buffer.alloc(150_000, 42);

  release.hash = createHash("sha256").update(msi).digest("hex");
  const requests = [];

  mockDownload(t, (url, target) => {
    requests.push(url);
    if (url === release.urls[0]) {
      writeFileSync(target, "partial");
      throw new Error("HTTP 500");
    }
    writeFileSync(target, zipSync({
      "setup.py": Buffer.from("ignore"),
      [release.name]: msi,
      "WAPT/control": Buffer.from("ignore")
    }, {
      level: 0
    }));
  });

  const path = await downloadOffice(release, cache);

  assert.deepEqual(readFileSync(path), msi);
  assert.equal(await downloadOffice(release, cache), path);
  assert.deepEqual(requests, release.urls);
  assert.deepEqual(readdirSync(cache), [ release.name ]);
});

test("Win7 官方和备用源均未通过 MSI 校验时拒绝打包并清除临时文件", async t => {
  const cache = temporary(t);

  const release = officeRelease("win32", "x64", true);

  mockDownload(t, (url, target) => {
    writeFileSync(target, url === release.urls[0] ? "bad" : zipSync({
      [release.name]: Buffer.from("changed")
    }, {
      level: 0
    }));
  });

  await assert.rejects(downloadOffice(release, cache), error => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors.length, 2);
    for (const cause of error.errors) {
      assert.match(cause.message, /校验失败/);
    }

    return true;
  });
  assert.deepEqual(readdirSync(cache), []);
});

test("构建缓存命中后仍校验引擎摘要，意外被替换时中断打包", async t => {
  const cache = temporary(t);

  const release = {
    name: "engine.msi",
    hash: createHash("sha256").update("ok").digest("hex"),
    urls: []
  };

  const path = join(cache, release.name);

  writeFileSync(path, "ok");
  assert.equal(await downloadOffice(release, cache), path);
  writeFileSync(path, "changed");
  await assert.rejects(downloadOffice(release, cache), /校验失败/);
});

test("只加载随应用分发的 LibreOffice，缺失时不回退到用户配置或系统程序", async t => {
  const root = temporary(t);

  const engine = findOffice.bundled(root);

  const other = join(root, process.platform === "win32" ? "soffice.exe" : "soffice");

  writeFileSync(other, "other", {
    mode: 0o700
  });
  writeFileSync(join(root, "office-path.txt"), other);
  assert.equal(await findOffice(root), undefined);
  mkdirSync(dirname(engine), {
    recursive: true
  });
  writeFileSync(engine, "sample", {
    mode: 0o700
  });
  assert.equal(await findOffice(root), engine);
});

test("转换前拒绝错误格式、伪装文件和加密 OOXML，取消时不启动程序", async () => {
  const controller = new AbortController();

  const convert = (name, data) => {
    return convertOffice("unavailable", name, data, controller.signal);
  };

  await assert.rejects(convert("报告.docm", Buffer.from("invalid")), /有效/);
  await assert.rejects(convert("报告.doc", Buffer.from("invalid")), /格式无效/);
  await assert.rejects(convert("报告.docx", Buffer.from("P")), /不匹配/);
  await assert.rejects(convert("报告.docx", Buffer.from("PK\u{3}\u{4}ppt/presentation.xml")), /不匹配/);
  await assert.rejects(convert("报告.pptx", Buffer.from("d0cf11e0a1b11ae1", "hex")), /加密/);
  controller.abort();
  await assert.rejects(convert("报告.docx", Buffer.from("P")), {
    name: "AbortError"
  });
});

test("运行中的转换支持取消，进程不存在时返回明确提示", async t => {
  const root = temporary(t);

  const task = new AbortController();

  await assert.rejects(runOffice(join(root, "missing"), [], root, task.signal), /无法启动/);
  const pending = runOffice(process.execPath, [
    "-e",
    "setTimeout(() => {}, 30000)"
  ], root, task.signal);

  task.abort();
  await assert.rejects(pending, /取消/);
});

test("文件夹导出保留同名文件，拒绝越界路径和非文档格式", async t => {
  const root = temporary(t);

  const name = "财务报表-001.png";

  writeFileSync(join(root, name), "original");
  await saveOutput(root, name, Buffer.from("updated"));
  assert.equal(readFileSync(join(root, name), "utf8"), "original");
  assert.equal(readFileSync(join(root, "财务报表-001 (2).png"), "utf8"), "updated");

  const long = "资料📄".repeat(40);

  const bytes = Buffer.from("page");

  for (const page of [
    "001",
    "002",
    "长图"
  ]) {
    const filename = saveOutput.nameFor(`${long}-${page}.png`, bytes);

    assert.ok(filename.endsWith(`-${page}.png`));
    assert.ok(Buffer.byteLength(filename) <= 232);
    assert.equal(Buffer.from(filename).toString(), filename);
  }

  await Promise.all([
    "../report.pdf",
    "C:\\file.png",
    "folder/page.jpg",
    "report.exe"
  ].map(filename => {
    return assert.rejects(saveOutput(root, filename, Buffer.from("x")), /无效/);
  }));
});
