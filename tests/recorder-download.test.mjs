/** 在独立缓存中模拟 curl，验证录屏资源续传、校验和正式文件替换。 */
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

import download from "../scripts/recorder/download.ts";

const content = "Desk Hub";

const model = {
  file: "model.bin",
  url: "https://example.invalid/model.bin",
  sha256: createHash("sha256").update(content).digest("hex")
};

const archive = {
  file: "ffmpeg.tgz",
  url: "https://example.invalid/ffmpeg.tgz",
  sha512: createHash("sha512").update(content).digest("base64")
};

/**
 * 使用真实传输和校验逻辑，仅替换 curl 执行过程。
 * @param t 当前测试上下文。
 * @param source 测试资源信息。
 * @param write 模拟下载到临时文件或抛出传输错误。
 * @returns 当前缓存目录、正式路径、临时文件和每次请求的续传标记。
 */
function setup(t, source, write) {
  const cache = mkdtempSync(join(tmpdir(), "recorder-download-"));

  const file = join(cache, source.file);

  const pending = `${file}.part`;

  const requests = [];

  t.mock.method(console, "info", t.mock.fn());
  t.mock.method(console, "warn", t.mock.fn());
  const curl = t.mock.method(childProcess, "execFileSync", (command, args) => {
    assert.equal(args.at(-1), source.url);
    assert.equal(args[args.indexOf("--output") + 1], pending);
    const resume = args.includes("--continue-at");

    requests.push(resume);
    write(pending, resume);

    return resume ? "206" : "200";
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

  return {
    cache,
    file,
    pending,
    requests
  };
}

const rangeError = {
  status: 22,
  stdout: "416"
};

for (const source of [
  model,
  archive
]) {
  for (const failure of [
    {
      status: 33,
      stdout: "200"
    },
    rangeError,
    undefined
  ]) {
    const reason = failure ? `curl ${failure.status} / HTTP ${failure.stdout}` : "续传后摘要不符";

    test(`${source.file} 遇到 ${reason} 时清除无效片段，完整重下一次并复用缓存`, async t => {
      const {
        cache, file, pending, requests
      } = setup(t, source, (target, resume) => {
        assert.equal(readFileSync(file, "utf8"), "旧缓存");

        if (resume && failure) {
          throw Object.assign(new Error("拒绝续传"), failure);
        }

        if (resume) {
          appendFileSync(target, " Hub");
        } else {
          assert.equal(existsSync(target), false);
          writeFileSync(target, content);
        }
      });

      writeFileSync(file, "旧缓存");
      writeFileSync(pending, "Bad!");
      assert.equal(await download(source, cache), file);
      assert.equal(readFileSync(file, "utf8"), content);
      assert.equal(await download(source, cache), file);
      assert.deepEqual(requests, [
        true,
        false
      ]);
      assert.deepEqual(readdirSync(cache), [
        source.file
      ]);
    });
  }
}

test("HTTP 416 时校验已完整的本地文件，无需重下", async t => {
  const {
    cache, file, pending, requests
  } = setup(t, model, () => {
    throw Object.assign(new Error("已到末尾"), rangeError);
  });

  writeFileSync(pending, content);
  assert.equal(await download(model, cache), file);
  assert.deepEqual(requests, [
    true
  ]);
});

test("网络中断保留进度，后续构建可接续并通过校验", async t => {
  const failure = new Error("连接中断");

  const {
    cache, file, pending, requests
  } = setup(t, archive, (target, resume) => {
    if (!resume) {
      writeFileSync(target, "Desk");

      throw failure;
    }

    appendFileSync(target, " Hub");
  });

  await assert.rejects(download(archive, cache), error => {
    return error === failure;
  });
  assert.equal(existsSync(file), false);
  assert.equal(readFileSync(pending, "utf8"), "Desk");
  assert.equal(await download(archive, cache), file);
  assert.deepEqual(requests, [
    false,
    true
  ]);
});

test("完整下载仍校验失败时终止，不污染正式缓存", async t => {
  const {
    cache, pending, requests
  } = setup(t, model, target => {
    writeFileSync(target, "未通过校验");
  });

  writeFileSync(pending, "残片");
  await assert.rejects(download(model, cache), /离线字幕模型校验失败/);
  assert.deepEqual(requests, [
    true,
    false
  ]);
  assert.deepEqual(readdirSync(cache), []);
});
