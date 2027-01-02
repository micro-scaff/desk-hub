/**
 * 在独立缓存中模拟 curl，验证限时切源、断点续传、并发保护和备用安装包校验。
 */
import {
  zipSync
} from "fflate";

import assert from "node:assert/strict";
import childProcess from "node:child_process";
import {
  createHash
} from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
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

/**
 * 拦截下载命令，按 curl 的自动续传参数和文件大小确定起始偏移量。
 * @param t 当前用例的测试上下文。
 * @param download 接收来源地址、目标文件路径、续传偏移量（字节）和 curl 参数的模拟下载函数。
 * @returns 当前用例独享的临时缓存目录。
 */
function mockDownload(t, download) {
  const cache = mkdtempSync(join(tmpdir(), "office-download-"));

  // 避免模拟的下载请求和故障混入实际构建日志。
  t.mock.method(console, "info", t.mock.fn());
  t.mock.method(console, "warn", t.mock.fn());

  const curl = t.mock.method(childProcess, "execFileSync", (command, args, options) => {
    assert.equal(args.includes("--silent"), false);
    assert.ok(options.stdio === "inherit" || options.stdio[2] === "inherit");

    const target = args[args.indexOf("--output") + 1];

    const resume = args.includes("--continue-at") && args[args.indexOf("--continue-at") + 1] === "-";

    const offset = resume && existsSync(target) ? statSync(target).size : 0;

    download(args.at(-1), target, offset, args);

    return offset > 0 ? "206" : "200";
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

// 单一来源可以区分原地址重试和切换备用地址。
const mac = officeRelease("darwin", "arm64");

const installer = {
  name: mac.name,
  hash: createHash("sha256").update("Desk Hub").digest("hex"),
  urls: mac.urls.slice(0, 1)
};

const rangeError = {
  status: 22,
  stdout: "416"
};

const scenarios = {
  "仅追加剩余字节": {
    offsets: [
      4
    ]
  },
  "已有片段损坏时校验失败并从头下载": {
    content: "Bad!",
    offsets: [
      4,
      0
    ]
  },
  "服务器拒绝续传时改为完整下载": {
    error: {
      status: 33,
      stdout: "200"
    },
    offsets: [
      4,
      0
    ]
  },
  "HTTP 416 且本地文件残缺时改为完整下载": {
    error: rangeError,
    offsets: [
      4,
      0
    ]
  },
  "HTTP 416 且本地文件完整时校验后直接写入缓存": {
    error: rangeError,
    content: "Desk Hub",
    offsets: [
      8
    ]
  }
};

for (const [
  action,
  scenario
] of Object.entries(scenarios)) {
  test(`安装包下载中断后重跑，${action}`, async t => {
    const offsets = [];

    let offline = true;

    const cache = mockDownload(t, (url, target, offset) => {
      if (offline) {
        writeFileSync(target, scenario.content ?? "Desk");

        throw new Error("连接中断");
      }

      offsets.push(offset);

      if (offset > 0 && scenario.error) {
        throw Object.assign(new Error("拒绝续传"), scenario.error);
      }

      if (offset === 0) {
        writeFileSync(target, "Desk Hub");
      } else {
        appendFileSync(target, " Hub");
      }
    });

    await assert.rejects(downloadOffice(installer, cache), AggregateError);
    assert.equal(existsSync(join(cache, installer.name)), false);
    offline = false;
    const path = await downloadOffice(installer, cache);

    assert.deepEqual(offsets, scenario.offsets);
    assert.equal(readFileSync(path, "utf8"), "Desk Hub");
    assert.deepEqual(readdirSync(cache), [
      installer.name
    ]);
  });
}

test("curl 报告传输不完整时，同一次调用自动重试并续传", async t => {
  const offsets = [];

  const cache = mockDownload(t, (url, target, offset) => {
    offsets.push(offset);

    if (offsets.length === 1) {
      writeFileSync(target, "Desk");

      throw Object.assign(new Error("传输中断"), {
        status: 18
      });
    }

    appendFileSync(target, " Hub");
  });

  const path = await downloadOffice(installer, cache);

  assert.deepEqual(offsets, [
    0,
    4
  ]);
  assert.equal(readFileSync(path, "utf8"), "Desk Hub");
});

test("首选源耗尽时限后，备用地址放宽低速限制并接续同一份 MSI", async t => {
  let now = 0;

  t.mock.method(performance, "now", () => {
    return now;
  });
  const release = officeRelease("win32", "ia32");

  release.hash = installer.hash;
  const attempts = [];

  const cache = mockDownload(t, (url, target, offset, args) => {
    attempts.push({
      url,
      offset,
      seconds: Number(args[args.indexOf("--max-time") + 1]),
      minimum: Number(args[args.indexOf("--speed-limit") + 1])
    });
    assert.equal(args[args.indexOf("--speed-time") + 1], "90");

    if (url === release.urls[0]) {
      writeFileSync(target, "Desk");
      now += 600_000;

      throw Object.assign(new Error("传输超时"), {
        status: 28
      });
    }

    appendFileSync(target, " Hub");
  });

  const path = await downloadOffice(release, cache);

  assert.equal(readFileSync(path, "utf8"), "Desk Hub");
  assert.deepEqual(attempts, [
    {
      url: release.urls[0],
      offset: 0,
      seconds: 600,
      minimum: 128 * 1024
    },
    {
      url: release.urls[1],
      offset: 4,
      seconds: 7200,
      minimum: 8 * 1024
    }
  ]);
});

test("同一来源拒绝续传后从头下载，不能重置总时限", async t => {
  let now = 0;

  t.mock.method(performance, "now", () => {
    return now;
  });
  const seconds = [];

  const cache = mockDownload(t, (_url, target, offset, args) => {
    seconds.push(Number(args[args.indexOf("--max-time") + 1]));

    if (offset > 0) {
      now += 30_000;

      throw Object.assign(new Error("拒绝续传"), {
        status: 33
      });
    }

    writeFileSync(target, "Desk Hub");
  });

  writeFileSync(join(cache, `${installer.name}.part`), "Desk");
  await downloadOffice(installer, cache);
  assert.deepEqual(seconds, [
    7200,
    7170
  ]);
});

test("同一安装包正在下载时拒绝第二个任务，首个任务完成后只保留校验通过的文件", async t => {
  const request = t.mock.fn((url, target) => {
    writeFileSync(target, "Desk Hub");
  });

  const cache = mockDownload(t, request);

  const first = downloadOffice(installer, cache);

  await assert.rejects(downloadOffice(installer, cache), /正在下载/);
  const path = await first;

  assert.equal(request.mock.callCount(), 1);
  assert.equal(readFileSync(path, "utf8"), "Desk Hub");
  assert.deepEqual(readdirSync(cache), [
    installer.name
  ]);
});

test("下载进程已退出时接管残留锁，从已有片段继续下载", async t => {
  const cache = mockDownload(t, (url, target, offset) => {
    assert.equal(offset, 4);
    appendFileSync(target, " Hub");
  });

  const path = join(cache, installer.name);

  const previous = childProcess.spawnSync(process.execPath, [
    "-e",
    ""
  ]);

  assert.equal(previous.status, 0);
  writeFileSync(`${path}.lock`, String(previous.pid));
  writeFileSync(`${path}.part`, "Desk");
  assert.equal(await downloadOffice(installer, cache), path);
  assert.equal(readFileSync(path, "utf8"), "Desk Hub");
  assert.deepEqual(readdirSync(cache), [
    installer.name
  ]);
});

test("Win7 归档返回 500 时仅提取备用包中的目标 MSI，校验成功后复用缓存", async t => {
  const release = officeRelease("win32", "ia32", true);

  const msi = Buffer.alloc(150_000, 42);

  release.hash = createHash("sha256").update(msi).digest("hex");
  const requests = [];

  const cache = mockDownload(t, (url, target, offset) => {
    requests.push(url);

    if (url === release.urls[0]) {
      writeFileSync(target, "partial");

      throw new Error("HTTP 500");
    }

    assert.equal(offset, 0);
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
