import {
  zipSync
} from "fflate";

import assert from "node:assert/strict";
import childProcess from "node:child_process";
import {
  createHash
} from "node:crypto";
import {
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
  join
} from "node:path";
import test from "node:test";

import downloadOffice from "../scripts/office/download.ts";
import officeRelease from "../scripts/office/release.ts";

function mockDownload(t, download) {
  const cache = mkdtempSync(join(tmpdir(), "office-download-"));

  // 避免模拟的下载请求和故障混入实际构建日志。
  t.mock.method(console, "info", t.mock.fn());
  t.mock.method(console, "warn", t.mock.fn());

  const curl = t.mock.method(childProcess, "execFileSync", (command, args) => {
    const target = args[args.indexOf("--output") + 1];

    download(args.at(-1), target);
  });

  syncBuiltinESMExports();
  t.after(() => {
    curl.mock.restore();
    syncBuiltinESMExports();
    rmSync(cache, {
      recursive: true,
      force: true
    });
  });

  return cache;
}

test("Win7 归档返回 500 时仅提取备用包中的目标 MSI，校验成功后复用缓存", async t => {
  const release = officeRelease("win32", "ia32", true);

  const msi = Buffer.alloc(150_000, 42);

  release.hash = createHash("sha256").update(msi).digest("hex");
  const requests = [];

  const cache = mockDownload(t, (url, target) => {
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
  assert.deepEqual(readdirSync(cache), [
    release.name
  ]);
});

test("Win7 官方和备用源均未通过 MSI 校验时拒绝打包并清除临时文件", async t => {
  const release = officeRelease("win32", "x64", true);

  const cache = mockDownload(t, (url, target) => {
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
